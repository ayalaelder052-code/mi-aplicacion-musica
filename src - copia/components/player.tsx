"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import type { PlaylistDTO, TrackDTO } from "@/lib/types";
import { formatTime } from "@/lib/format";
import { Icon } from "@/components/icons";
import { Cover } from "@/components/cover";
import { Seal } from "@/components/seal";

let clockProgress = 0;
let clockDuration = 0;
const clockListeners = new Set<() => void>();

function publishClock(progress: number, duration: number) {
  clockProgress = progress;
  clockDuration = duration;
  clockListeners.forEach((listener) => listener());
}

export function usePlaybackClock() {
  const progress = useSyncExternalStore(
    (listener) => {
      clockListeners.add(listener);
      return () => clockListeners.delete(listener);
    },
    () => clockProgress,
    () => 0,
  );
  const duration = useSyncExternalStore(
    (listener) => {
      clockListeners.add(listener);
      return () => clockListeners.delete(listener);
    },
    () => clockDuration,
    () => 0,
  );
  return { progress, duration };
}

type RepeatMode = "off" | "all" | "one";

type PlayerApi = {
  queue: TrackDTO[];
  index: number;
  current: TrackDTO | null;
  playing: boolean;
  volume: number;
  shuffle: boolean;
  repeat: RepeatMode;
  queueOpen: boolean;
  favoriteIds: number[];
  playlists: PlaylistDTO[];
  error: string;
  playTrack: (track: TrackDTO, list?: TrackDTO[]) => void;
  importAndPlay: (track: TrackDTO, list?: TrackDTO[]) => Promise<void>;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  seek: (seconds: number) => void;
  setVolume: (value: number) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setQueueOpen: (open: boolean) => void;
  jumpTo: (index: number) => void;
  isFavorite: (id: number) => boolean;
  toggleFavorite: (track: TrackDTO) => Promise<void>;
  refreshPlaylists: () => Promise<PlaylistDTO[]>;
  ensureTrack: (track: TrackDTO) => Promise<TrackDTO>;
};

const PlayerContext = createContext<PlayerApi | null>(null);

export function usePlayer() {
  const value = useContext(PlayerContext);
  if (!value) throw new Error("El reproductor no está listo.");
  return value;
}

async function postTrack(track: TrackDTO) {
  const response = await fetch("/api/tracks", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(track),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "No se pudo guardar la pieza.");
  return data.track as TrackDTO;
}

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const loadedUrl = useRef("");
  const pendingSeek = useRef(0);
  const listenId = useRef<number | null>(null);
  const lastReport = useRef(0);
  const errorBurst = useRef(0);
  const hydrated = useRef(false);
  const imported = useRef(new Map<string, TrackDTO>());
  const [queue, setQueue] = useState<TrackDTO[]>([]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const progressRef = useRef(0);
  const [volume, setVolumeState] = useState(0.86);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>("off");
  const [queueOpen, setQueueOpen] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<number[]>([]);
  const [playlists, setPlaylists] = useState<PlaylistDTO[]>([]);
  const [error, setError] = useState("");

  const current = queue[index] ?? null;
  const stateRef = useRef({ queue, index, repeat, shuffle, playing, current });
  stateRef.current = { queue, index, repeat, shuffle, playing, current };

  useEffect(() => {
    try {
      const raw = localStorage.getItem("sola-player");
      if (raw) {
        const data = JSON.parse(raw);
        if (Array.isArray(data.queue) && data.queue.length) {
          setQueue(data.queue);
          setIndex(Math.min(data.index || 0, data.queue.length - 1));
          pendingSeek.current = Number(data.progress) || 0;
          progressRef.current = Number(data.progress) || 0;
        }
        if (typeof data.volume === "number") setVolumeState(data.volume);
        if (data.repeat === "off" || data.repeat === "all" || data.repeat === "one") setRepeat(data.repeat);
        if (typeof data.shuffle === "boolean") setShuffle(data.shuffle);
      }
    } catch {
      /* la sala puede empezar en silencio */
    }
    hydrated.current = true;
    fetch("/api/favorites")
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => data?.ids && setFavoriteIds(data.ids))
      .catch(() => undefined);
    fetch("/api/playlists")
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => data?.playlists && setPlaylists(data.playlists))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    const snapshot = { queue, index, volume, shuffle, repeat, progress: progressRef.current };
    localStorage.setItem("sola-player", JSON.stringify(snapshot));
  }, [queue, index, volume, shuffle, repeat]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
  }, [volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !current) return;
    if (loadedUrl.current !== current.audioUrl) {
      loadedUrl.current = current.audioUrl;
      audio.src = current.audioUrl;
      listenId.current = null;
      lastReport.current = 0;
      progressRef.current = pendingSeek.current || 0;
      publishClock(progressRef.current, current.durationSec || 0);
      setError("");
      const seekTo = pendingSeek.current;
      pendingSeek.current = 0;
      const onReady = () => {
        if (seekTo > 1 && Number.isFinite(audio.duration)) {
          audio.currentTime = Math.min(seekTo, Math.max(audio.duration - 1, 0));
        }
        if (stateRef.current.playing) audio.play().catch(() => setPlaying(false));
      };
      audio.addEventListener("loadedmetadata", onReady, { once: true });
      return;
    }
    if (playing) audio.play().catch(() => setPlaying(false));
    else audio.pause();
  }, [current, playing]);

  useEffect(() => {
    if (!playing || !current || current.id <= 0 || listenId.current) return;
    let cancelled = false;
    fetch("/api/history", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ trackId: current.id, seconds: 1 }),
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!cancelled && data?.id) listenId.current = data.id;
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [current?.id, playing]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (event.code === "Space") {
        event.preventDefault();
        setPlaying((value) => !value);
      } else if (event.code === "ArrowRight") {
        event.preventDefault();
        const audio = audioRef.current;
        if (audio) audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 10);
      } else if (event.code === "ArrowLeft") {
        event.preventDefault();
        const audio = audioRef.current;
        if (audio) audio.currentTime = Math.max(0, audio.currentTime - 10);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function go(delta: number) {
    const { queue: q, index: i, shuffle: sh, repeat: rep } = stateRef.current;
    if (!q.length) return;
    if (sh && q.length > 1) {
      let nextIndex = i;
      while (nextIndex === i) nextIndex = Math.floor(Math.random() * q.length);
      setIndex(nextIndex);
      setPlaying(true);
      return;
    }
    const nextIndex = i + delta;
    if (nextIndex >= 0 && nextIndex < q.length) {
      setIndex(nextIndex);
      setPlaying(true);
      return;
    }
    if (delta > 0 && rep === "all") {
      setIndex(0);
      setPlaying(true);
      return;
    }
    if (delta < 0) {
      const audio = audioRef.current;
      if (audio) audio.currentTime = 0;
    } else setPlaying(false);
  }

  function playTrack(track: TrackDTO, list?: TrackDTO[]) {
    const nextQueue = list && list.length ? list : [track];
    const nextIndex = Math.max(
      0,
      nextQueue.findIndex((item) => item.externalId === track.externalId || (track.id > 0 && item.id === track.id)),
    );
    const same = current && current.externalId === track.externalId && index === nextIndex;
    setQueue(nextQueue);
    setIndex(nextIndex);
    setPlaying(same ? !playing : true);
  }

  async function ensureTrack(track: TrackDTO) {
    if (track.id > 0) return track;
    const cached = imported.current.get(track.externalId);
    if (cached) return cached;
    const saved = await postTrack(track);
    imported.current.set(track.externalId, saved);
    return saved;
  }

  async function importAndPlay(track: TrackDTO, list?: TrackDTO[]) {
    const source = list && list.length ? list : [track];
    const saved = await Promise.all(source.map((item) => ensureTrack(item)));
    const match = saved.find((item) => item.externalId === track.externalId) ?? saved[0];
    playTrack(match, saved);
  }

  async function refreshPlaylists() {
    const response = await fetch("/api/playlists");
    if (!response.ok) return playlists;
    const data = await response.json();
    setPlaylists(data.playlists || []);
    return (data.playlists || []) as PlaylistDTO[];
  }

  async function toggleFavorite(track: TrackDTO) {
    const saved = await ensureTrack(track);
    const previous = favoriteIds;
    setFavoriteIds((ids) => (ids.includes(saved.id) ? ids.filter((id) => id !== saved.id) : [...ids, saved.id]));
    const response = await fetch("/api/favorites", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ trackId: saved.id }),
    });
    if (!response.ok) {
      setFavoriteIds(previous);
      return;
    }
    const data = await response.json();
    if (data.ids) setFavoriteIds(data.ids);
    if (track.id <= 0) {
      setQueue((items) => items.map((item) => (item.externalId === saved.externalId ? saved : item)));
    }
  }

  const api = useMemo<PlayerApi>(
    () => ({
      queue,
      index,
      current,
      playing,
      volume,
      shuffle,
      repeat,
      queueOpen,
      favoriteIds,
      playlists,
      error,
      playTrack,
      importAndPlay,
      toggle: () => setPlaying((value) => !value),
      next: () => go(1),
      prev: () => {
        const audio = audioRef.current;
        if (audio && audio.currentTime > 3) {
          audio.currentTime = 0;
          return;
        }
        go(-1);
      },
      seek: (seconds: number) => {
        const audio = audioRef.current;
        if (!audio) return;
        audio.currentTime = seconds;
        progressRef.current = seconds;
        publishClock(seconds, clockDuration || current?.durationSec || seconds);
      },
      setVolume: setVolumeState,
      toggleShuffle: () => setShuffle((value) => !value),
      cycleRepeat: () => setRepeat((value) => (value === "off" ? "all" : value === "all" ? "one" : "off")),
      setQueueOpen,
      jumpTo: (nextIndex: number) => {
        setIndex(nextIndex);
        setPlaying(true);
      },
      isFavorite: (id: number) => favoriteIds.includes(id),
      toggleFavorite,
      refreshPlaylists,
      ensureTrack,
    }),
    [queue, index, current, playing, volume, shuffle, repeat, queueOpen, favoriteIds, playlists, error],
  );

  return (
    <PlayerContext.Provider value={api}>
      {children}
      <audio
        ref={audioRef}
        preload="none"
        onTimeUpdate={(event) => {
          const audio = event.currentTarget;
          progressRef.current = audio.currentTime;
          publishClock(audio.currentTime, Number.isFinite(audio.duration) ? audio.duration : current?.durationSec || 0);
          if (listenId.current && audio.currentTime - lastReport.current > 12) {
            lastReport.current = audio.currentTime;
            fetch("/api/history", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ trackId: current?.id, listenId: listenId.current, seconds: Math.round(audio.currentTime) }),
            }).catch(() => undefined);
          }
        }}
        onEnded={() => {
          if (stateRef.current.repeat === "one") {
            const audio = audioRef.current;
            if (audio) {
              audio.currentTime = 0;
              audio.play().catch(() => undefined);
            }
            return;
          }
          go(1);
        }}
        onPlaying={() => {
          errorBurst.current = 0;
          setError("");
        }}
        onError={() => {
          errorBurst.current += 1;
          if (errorBurst.current > Math.max(stateRef.current.queue.length, 1)) {
            setPlaying(false);
            setError("El audio no está disponible ahora.");
            return;
          }
          setError("Esta pieza no respondió. Paso a la siguiente.");
          window.setTimeout(() => go(1), 900);
        }}
      />
    </PlayerContext.Provider>
  );
}

export function PlayerDock() {
  const player = usePlayer();
  const clock = usePlaybackClock();
  const { current, playing, volume, shuffle, repeat, queue, index, queueOpen } = player;
  const progress = clock.progress;
  const shownDuration = clock.duration || current?.durationSec || 0;

  if (!current) {
    return (
      <footer className="dock dock-idle">
        <img src="/brand/logo.jpg" alt="" className="mark" width={48} height={48} />
        <div>
          <strong>La sala está en silencio.</strong>
          <span className="muted"> Elige una pieza o abre la radio de la casa.</span>
        </div>
        <Link href="/radio" className="btn-brass">
          Radio
        </Link>
      </footer>
    );
  }

  return (
    <>
      <footer className="dock">
        <div className="dock-track">
          <div className="thumb">
            <Cover src={current.coverUrl} title={current.title} />
          </div>
          <div className="who">
            <strong>{current.title}</strong>
            <span>{current.artist}</span>
          </div>
          <button
            className={`icon-btn heart ${player.isFavorite(current.id) ? "on" : ""}`}
            aria-label="Guardar en favoritas"
            onClick={() => player.toggleFavorite(current)}
          >
            <Icon name={player.isFavorite(current.id) ? "heart-fill" : "heart"} />
          </button>
        </div>
        <div className="dock-center">
          <div className="transport">
            <button className={`icon-btn ${shuffle ? "on" : ""}`} aria-label="Aleatorio" onClick={player.toggleShuffle}>
              <Icon name="shuffle" />
            </button>
            <button className="icon-btn" aria-label="Anterior" onClick={player.prev}>
              <Icon name="prev" />
            </button>
            <button className="play-main" aria-label={playing ? "Pausar" : "Reproducir"} onClick={player.toggle}>
              <Icon name={playing ? "pause" : "play"} size={20} />
            </button>
            <button className="icon-btn" aria-label="Siguiente" onClick={player.next}>
              <Icon name="next" />
            </button>
            <button className={`icon-btn ${repeat !== "off" ? "on" : ""}`} aria-label="Repetir" onClick={player.cycleRepeat}>
              <Icon name="repeat" />
            </button>
          </div>
          <div className="scrub">
            <span>{formatTime(progress)}</span>
            <input
              type="range"
              min={0}
              max={shownDuration || 0}
              step={0.1}
              value={Math.min(progress, shownDuration || 0)}
              aria-label="Posición"
              onChange={(event) => player.seek(Number(event.target.value))}
            />
            <span>{formatTime(shownDuration)}</span>
          </div>
          {player.error ? <p className="dock-error">{player.error}</p> : null}
        </div>
        <div className="dock-side">
          <button className={`icon-btn ${queueOpen ? "on" : ""}`} aria-label="Cola" onClick={() => player.setQueueOpen(!queueOpen)}>
            <Icon name="queue" />
          </button>
          <Icon name="volume" size={16} />
          <input className="vol" type="range" min={0} max={1} step={0.01} value={volume} aria-label="Volumen" onChange={(event) => player.setVolume(Number(event.target.value))} />
          <Link href="/ahora" className="icon-btn" aria-label="Abrir ahora">
            <Icon name="expand" />
          </Link>
        </div>
      </footer>
      {queueOpen ? (
        <aside className="queue-panel">
          <header>
            <div>
              <p className="kicker">Cola</p>
              <strong>{queue.length} piezas</strong>
            </div>
            <button className="icon-btn" aria-label="Cerrar cola" onClick={() => player.setQueueOpen(false)}>
              <Icon name="close" />
            </button>
          </header>
          <ol>
            {queue.map((track, trackIndex) => (
              <li key={`${track.externalId}-${trackIndex}`} className={trackIndex === index ? "on" : ""}>
                <button onClick={() => player.jumpTo(trackIndex)}>
                  <span className="q-thumb">
                    <Cover src={track.coverUrl} title={track.title} />
                  </span>
                  <span>
                    <strong>{track.title}</strong>
                    <span className="muted"> {track.artist}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </aside>
      ) : null}
    </>
  );
}
