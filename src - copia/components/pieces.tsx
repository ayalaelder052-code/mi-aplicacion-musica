"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AlbumDTO, PlaylistDTO, TrackDTO } from "@/lib/types";
import { formatTime, moodMeta } from "@/lib/format";
import { Icon } from "@/components/icons";
import { usePlayer } from "@/components/player";
import { Cover } from "@/components/cover";

export { Cover };

export function AlbumCard({ album, tracks }: { album: AlbumDTO; tracks: TrackDTO[] }) {
  const player = usePlayer();
  return (
    <article className="album-card">
      <div className="cover-wrap">
        <Link href={`/album/${album.albumId}`}>
          <Cover src={album.coverUrl} title={album.album} />
        </Link>
        <button
          className="play-fab"
          aria-label={`Poner ${album.album}`}
          onClick={() => tracks[0] && player.playTrack(tracks[0], tracks)}
        >
          <Icon name="play" size={16} />
        </button>
      </div>
      <Link href={`/album/${album.albumId}`}>
        <h3>{album.album}</h3>
        <p>
          {album.artist} · {album.trackCount}
        </p>
      </Link>
    </article>
  );
}

export function TrackCard({ track, queue }: { track: TrackDTO; queue: TrackDTO[] }) {
  const player = usePlayer();
  return (
    <article className="track-card">
      <div className="cover-wrap">
        <Cover src={track.coverUrl} title={track.title} />
        <button className="play-fab" aria-label={`Poner ${track.title}`} onClick={() => player.playTrack(track, queue)}>
          <Icon name="play" size={16} />
        </button>
      </div>
      <h3>{track.title}</h3>
      <p>{track.artist}</p>
    </article>
  );
}

export function TrackRow({
  track,
  queue,
  index,
  showAlbum = true,
  onRemove,
}: {
  track: TrackDTO;
  queue?: TrackDTO[];
  index?: number;
  showAlbum?: boolean;
  onRemove?: () => void;
}) {
  const player = usePlayer();
  const on = player.current?.externalId === track.externalId;
  return (
    <div className={`track-row ${on ? "on" : ""}`}>
      <button className="num" onClick={() => (track.id > 0 ? player.playTrack(track, queue) : player.importAndPlay(track, queue))} aria-label={`Poner ${track.title}`}>
        {on && player.playing ? <span className="eq"><i /><i /><i /></span> : <span>{index !== undefined ? index + 1 : "–"}</span>}
      </button>
      <Cover src={track.coverUrl} title={track.title} />
      <button className="track-meta" onClick={() => (track.id > 0 ? player.playTrack(track, queue) : player.importAndPlay(track, queue))}>
        <strong>{track.title}</strong>
        <span>{track.artist}</span>
      </button>
      {showAlbum ? (
        <Link className="album-col muted" href={`/album/${track.albumId}`}>
          {track.album}
        </Link>
      ) : (
        <span className="album-col muted">{moodMeta(track.mood).label}</span>
      )}
      <span className="time-col">{formatTime(track.durationSec)}</span>
      <div className="row-tools">
        <button className={`icon-btn heart ${player.isFavorite(track.id) ? "on" : ""}`} aria-label="Favorita" onClick={() => player.toggleFavorite(track)}>
          <Icon name={player.isFavorite(track.id) ? "heart-fill" : "heart"} size={16} />
        </button>
        <SaveMenu track={track} />
        {onRemove ? (
          <button className="icon-btn" aria-label="Quitar" onClick={onRemove}>
            <Icon name="close" size={16} />
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function SaveMenu({ track }: { track: TrackDTO }) {
  const player = usePlayer();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");

  async function add(playlistId: number) {
    const saved = await player.ensureTrack(track);
    const response = await fetch(`/api/playlists/${playlistId}/tracks`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ trackId: saved.id }),
    });
    setNote(response.ok ? "Guardada en la lista." : "No se pudo guardar.");
    setTimeout(() => setNote(""), 1600);
  }

  async function create() {
    if (name.trim().length < 2) return;
    const response = await fetch("/api/playlists", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, coverMood: track.mood || "brass" }),
    });
    const data = await response.json();
    if (response.ok && data.id) {
      await player.refreshPlaylists();
      await add(data.id);
      setName("");
    }
  }

  return (
    <div style={{ position: "relative" }}>
      <button className="icon-btn" aria-label="Añadir a una lista" onClick={() => setOpen((value) => !value)}>
        <Icon name="plus" size={16} />
      </button>
      {open ? (
        <div className="menu-pop">
          {player.playlists.length === 0 ? <p className="muted">Todavía no hay listas.</p> : null}
          {player.playlists.map((playlist) => (
            <button key={playlist.id} onClick={() => add(playlist.id)}>
              {playlist.name}
            </button>
          ))}
          <div className="mini">
            <input className="inline-input" value={name} placeholder="Nueva lista" onChange={(event) => setName(event.target.value)} />
            <button className="icon-btn" aria-label="Crear lista" onClick={create}>
              <Icon name="plus" size={14} />
            </button>
          </div>
          {note ? <p className="muted">{note}</p> : null}
        </div>
      ) : null}
    </div>
  );
}

export function PlayAll({ tracks, label = "Poner la sala" }: { tracks: TrackDTO[]; label?: string }) {
  const player = usePlayer();
  if (!tracks.length) return null;
  return (
    <button className="btn-brass" onClick={() => player.playTrack(tracks[0], tracks)}>
      <Icon name="play" size={16} /> {label}
    </button>
  );
}

export function PlaylistCard({ playlist }: { playlist: PlaylistDTO }) {
  return (
    <Link href={`/listas/${playlist.id}`} className="plist-card">
      <div className={`plist-cover mood-${playlist.coverMood}`}>
        {playlist.coverUrl ? <img src={playlist.coverUrl} alt="" /> : <img src="/brand/logo.jpg" alt="" />}
      </div>
      <div className="body">
        <h3>{playlist.name}</h3>
        <p>{playlist.description || "Lista privada"}</p>
        <p>{playlist.trackCount} piezas</p>
      </div>
    </Link>
  );
}

export function RemoveButton({ playlistId, trackId }: { playlistId: number; trackId: number }) {
  const router = useRouter();
  return (
    <button
      className="icon-btn"
      aria-label="Quitar de la lista"
      onClick={async () => {
        await fetch(`/api/playlists/${playlistId}/tracks?trackId=${trackId}`, { method: "DELETE" });
        router.refresh();
      }}
    >
      <Icon name="close" size={16} />
    </button>
  );
}
