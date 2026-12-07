"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { HistoryItem, TrackDTO } from "@/lib/types";
import { TrackRow } from "@/components/pieces";
import { PlayAll } from "@/components/pieces";

export function LibraryView({
  tab,
  favorites,
  history,
  tracks,
}: {
  tab: string;
  favorites: TrackDTO[];
  history: HistoryItem[];
  tracks: TrackDTO[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [album, setAlbum] = useState("");
  const [audioUrl, setAudioUrl] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function addOwn(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    const response = await fetch("/api/tracks", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        mode: "propia",
        title,
        artist,
        album: album || "Piezas tuyas",
        audioUrl,
        coverUrl,
        mood: "propia",
        source: "Tu enlace",
      }),
    });
    const data = await response.json().catch(() => ({}));
    setPending(false);
    if (!response.ok) {
      setError(data.error || "No se pudo agregar.");
      return;
    }
    setTitle("");
    setArtist("");
    setAlbum("");
    setAudioUrl("");
    setCoverUrl("");
    router.refresh();
  }

  const own = tracks.filter((track) => track.source === "Tu enlace");

  return (
    <div>
      <header className="page-head">
        <div>
          <p className="kicker">Biblioteca</p>
          <h1>Lo que te quedas.</h1>
        </div>
        <PlayAll tracks={tab === "historial" ? history.map((item) => item.track) : tab === "favoritas" ? favorites : tracks} />
      </header>
      <div className="tabs">
        {[
          ["favoritas", "Favoritas"],
          ["historial", "Historial"],
          ["sala", "Toda la sala"],
          ["agregar", "Agregar enlace"],
        ].map(([id, label]) => (
          <button key={id} className={`tab ${tab === id ? "on" : ""}`} onClick={() => router.push(`/biblioteca?tab=${id}`)}>
            {label}
          </button>
        ))}
      </div>

      {tab === "favoritas" ? (
        favorites.length ? (
          <div className="track-list">
            {favorites.map((track, index) => (
              <TrackRow key={track.id} track={track} queue={favorites} index={index} />
            ))}
          </div>
        ) : (
          <div className="empty">
            <h2>Todavía no marcas favoritas.</h2>
            <p>El corazón de una pieza la guarda aquí, solo para ti.</p>
          </div>
        )
      ) : null}

      {tab === "historial" ? (
        history.length ? (
          <div className="track-list">
            {history.map((item, index) => (
              <TrackRow key={item.track.id} track={item.track} queue={history.map((row) => row.track)} index={index} />
            ))}
          </div>
        ) : (
          <div className="empty">
            <h2>La sala aún no recuerda nada.</h2>
            <p>Cuando pongas una pieza, quedará aquí.</p>
          </div>
        )
      ) : null}

      {tab === "sala" ? (
        <div className="track-list">
          {tracks.map((track, index) => (
            <TrackRow key={track.id} track={track} queue={tracks} index={index} />
          ))}
        </div>
      ) : null}

      {tab === "agregar" ? (
        <div className="two-col">
          <form className="form-card" onSubmit={addOwn}>
            <p className="kicker">Tu enlace</p>
            <h2>Trae una pieza tuya</h2>
            <p className="muted">Pega un enlace directo a un audio que ya sea tuyo o libre. SOLA no descarga música de otras plataformas.</p>
            <div className="field">
              <span>Título</span>
              <input value={title} onChange={(event) => setTitle(event.target.value)} required />
            </div>
            <div className="field">
              <span>Artista</span>
              <input value={artist} onChange={(event) => setArtist(event.target.value)} required />
            </div>
            <div className="field">
              <span>Álbum</span>
              <input value={album} onChange={(event) => setAlbum(event.target.value)} />
            </div>
            <div className="field">
              <span>Enlace de audio</span>
              <input value={audioUrl} onChange={(event) => setAudioUrl(event.target.value)} placeholder="https://" required />
            </div>
            <div className="field">
              <span>Portada, si tienes</span>
              <input value={coverUrl} onChange={(event) => setCoverUrl(event.target.value)} placeholder="https://" />
            </div>
            {error ? <p className="form-error">{error}</p> : null}
            <button className="btn-brass" disabled={pending}>
              {pending ? "Guardando…" : "Guardar en la sala"}
            </button>
          </form>
          <div>
            <p className="kicker">Ya trajiste</p>
            <h2>{own.length ? `${own.length} piezas tuyas` : "Nada todavía"}</h2>
            <div className="track-list">
              {own.map((track, index) => (
                <div key={track.id}>
                  <TrackRow track={track} queue={own} index={index} />
                  <button
                    className="btn-danger"
                    onClick={async () => {
                      await fetch(`/api/tracks?id=${track.id}`, { method: "DELETE" });
                      router.refresh();
                    }}
                  >
                    Quitar
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
