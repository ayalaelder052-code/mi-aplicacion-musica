"use client";

import { useMemo, useState } from "react";
import type { AlbumDTO, TrackDTO } from "@/lib/types";
import { MOODS } from "@/lib/format";
import { AlbumCard, TrackRow } from "@/components/pieces";
import { usePlayer } from "@/components/player";

export function ExploreView({
  tracks,
  albums,
  initialQuery = "",
}: {
  tracks: TrackDTO[];
  albums: AlbumDTO[];
  initialQuery?: string;
}) {
  const player = usePlayer();
  const [query, setQuery] = useState(initialQuery);
  const [mood, setMood] = useState("todas");
  const [archive, setArchive] = useState<TrackDTO[]>([]);
  const [searching, setSearching] = useState(false);
  const [archiveNote, setArchiveNote] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tracks.filter((track) => {
      const moodOk = mood === "todas" || track.mood === mood;
      if (!moodOk) return false;
      if (!q) return true;
      return [track.title, track.artist, track.album, track.mood].join(" ").toLowerCase().includes(q);
    });
  }, [tracks, query, mood]);

  const visibleAlbums = useMemo(() => {
    const ids = new Set(filtered.map((track) => track.albumId));
    return albums.filter((album) => ids.has(album.albumId));
  }, [albums, filtered]);

  async function searchArchive() {
    const q = query.trim();
    if (q.length < 2) {
      setArchiveNote("Escribe al menos dos letras para buscar en el archivo libre.");
      return;
    }
    setSearching(true);
    setArchiveNote("");
    const response = await fetch(`/api/archive?q=${encodeURIComponent(q)}`);
    const data = await response.json().catch(() => ({ tracks: [] }));
    setArchive(data.tracks || []);
    setSearching(false);
    if (!data.tracks?.length) {
      setArchiveNote(data.error || "No encontré piezas libres con esa búsqueda. Prueba otro nombre.");
    }
  }

  return (
    <div>
      <header className="page-head">
        <div>
          <p className="kicker">Explorar</p>
          <h1>La estantería libre.</h1>
          <p className="lede">Todo lo que ya vive en tu sala, y más allá el archivo de Internet Archive filtrado por licencias abiertas.</p>
        </div>
      </header>
      <div className="search" style={{ maxWidth: "100%", marginBottom: 14 }}>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Busca en tu sala"
          aria-label="Buscar en la sala"
        />
        <button className="btn-brass" type="button" onClick={searchArchive} disabled={searching}>
          {searching ? "Buscando…" : "Archivo libre"}
        </button>
      </div>
      <div className="mood-row" style={{ marginBottom: 18 }}>
        <button className={`mood-chip ${mood === "todas" ? "on" : ""}`} onClick={() => setMood("todas")}>
          Todas
        </button>
        {MOODS.filter((item) => tracks.some((track) => track.mood === item.id)).map((item) => (
          <button key={item.id} className={`mood-chip ${mood === item.id ? "on" : ""}`} onClick={() => setMood(item.id)}>
            {item.label}
          </button>
        ))}
      </div>

      {!query && mood === "todas" ? (
        <section className="section">
          <div className="section-head">
            <div>
              <p className="kicker">{visibleAlbums.length} discos</p>
              <h2>Álbumes</h2>
            </div>
          </div>
          <div className="grid-albums">
            {visibleAlbums.map((album) => (
              <AlbumCard key={album.albumId} album={album} tracks={tracks.filter((track) => track.albumId === album.albumId)} />
            ))}
          </div>
        </section>
      ) : (
        <section className="section">
          <div className="section-head">
            <div>
              <p className="kicker">{filtered.length} piezas</p>
              <h2>En tu sala</h2>
            </div>
          </div>
          <div className="track-list">
            {filtered.slice(0, 40).map((track, index) => (
              <TrackRow key={track.id} track={track} queue={filtered} index={index} />
            ))}
          </div>
          {filtered.length === 0 ? <div className="empty">Nada con ese nombre en la sala. Prueba el archivo libre.</div> : null}
        </section>
      )}

      {archive.length || archiveNote || searching ? (
        <section className="section">
          <div className="section-head">
            <div>
              <p className="kicker">Internet Archive</p>
              <h2>Más música libre</h2>
            </div>
          </div>
          {archiveNote ? <p className="muted">{archiveNote}</p> : null}
          <div className="track-list">
            {archive.map((track, index) => (
              <TrackRow key={track.externalId} track={track} queue={archive} index={index} />
            ))}
          </div>
          {archive[0] ? (
            <div className="row-actions">
              <button className="btn-ghost" onClick={() => player.importAndPlay(archive[0], archive)}>
                Poner resultados
              </button>
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
