"use client";

import Link from "next/link";
import { formatTime, moodMeta } from "@/lib/format";
import { Cover } from "@/components/cover";
import { Icon } from "@/components/icons";
import { PlayerDock, usePlaybackClock, usePlayer } from "@/components/player";

export function AhoraView() {
  const player = usePlayer();
  const clock = usePlaybackClock();
  const current = player.current;

  if (!current) {
    return (
      <div className="empty">
        <p className="kicker">Ahora</p>
        <h2>No hay nada en el plato.</h2>
        <p>Elige una pieza en la sala o deja que la radio decida.</p>
        <div className="row-actions">
          <Link href="/" className="btn-brass">
            Volver a la sala
          </Link>
          <Link href="/radio" className="btn-ghost">
            Abrir radio
          </Link>
        </div>
      </div>
    );
  }

  const shown = clock.duration || current.durationSec || 0;

  return (
    <div className="now-screen">
      <div className="vinyl-stage">
        <div className={`vinyl ${player.playing ? "spin" : "spin paused"}`}>
          <div className="label">
            <Cover src={current.coverUrl} title={current.title} />
          </div>
        </div>
      </div>
      <div className="now-copy">
        <p className="kicker">{moodMeta(current.mood).label} · {current.license || "Libre"}</p>
        <h1>{current.title}</h1>
        <p className="lede">
          {current.artist}
          <br />
          {current.album}
          {current.year ? ` · ${current.year}` : ""}
        </p>
        <div className="scrub" style={{ maxWidth: 420, margin: "18px 0" }}>
          <span>{formatTime(clock.progress)}</span>
          <input
            type="range"
            min={0}
            max={shown || 0}
            step={0.1}
            value={Math.min(clock.progress, shown || 0)}
            aria-label="Posición"
            onChange={(event) => player.seek(Number(event.target.value))}
          />
          <span>{formatTime(shown)}</span>
        </div>
        <div className="row-actions">
          <button className="icon-btn" aria-label="Anterior" onClick={player.prev}>
            <Icon name="prev" />
          </button>
          <button className="play-main" aria-label={player.playing ? "Pausar" : "Reproducir"} onClick={player.toggle}>
            <Icon name={player.playing ? "pause" : "play"} />
          </button>
          <button className="icon-btn" aria-label="Siguiente" onClick={player.next}>
            <Icon name="next" />
          </button>
          <button className={`icon-btn heart ${player.isFavorite(current.id) ? "on" : ""}`} onClick={() => player.toggleFavorite(current)}>
            <Icon name={player.isFavorite(current.id) ? "heart-fill" : "heart"} />
          </button>
        </div>
        <p className="license-note">
          {current.source}. {current.license}
          {current.licenseUrl ? (
            <>
              {" "}
              · <a href={current.licenseUrl} target="_blank" rel="noreferrer">ver licencia</a>
            </>
          ) : null}
          {current.artist.includes("Kevin MacLeod") ? " · Kevin MacLeod (incompetech.com), CC BY." : null}
        </p>
        <div className="now-side">
          <p className="kicker">A continuación</p>
          <div className="track-list">
            {player.queue.slice(player.index + 1, player.index + 5).map((track) => (
              <button key={track.externalId} className="track-row" onClick={() => player.playTrack(track, player.queue)}>
                <span className="q-thumb" style={{ width: 42, height: 42, borderRadius: 8, overflow: "hidden" }}>
                  <Cover src={track.coverUrl} title={track.title} />
                </span>
                <span className="track-meta">
                  <strong>{track.title}</strong>
                  <span>{track.artist}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
