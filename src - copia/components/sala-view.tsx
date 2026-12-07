"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { AlbumDTO, PlaylistDTO, TrackDTO } from "@/lib/types";
import { greetingForHour, moodMeta } from "@/lib/format";
import { AlbumCard, PlayAll, PlaylistCard, TrackCard } from "@/components/pieces";
import { usePlayer } from "@/components/player";

type Shelf = { id: string; title: string; kicker: string; tracks: TrackDTO[] };

export function SalaView({
  stats,
  favorites,
  recent,
  featured,
  featuredTracks,
  albums,
  daily,
  shelves,
  playlists,
  library,
}: {
  stats: { tracks: number; favorites: number; playlists: number; listens: number; minutes: number };
  favorites: TrackDTO[];
  recent: TrackDTO[];
  featured: AlbumDTO | null;
  featuredTracks: TrackDTO[];
  albums: AlbumDTO[];
  daily: TrackDTO[];
  shelves: Shelf[];
  playlists: PlaylistDTO[];
  library: TrackDTO[];
}) {
  const player = usePlayer();
  const [greeting, setGreeting] = useState("Hola");
  const [dateLabel, setDateLabel] = useState("");

  useEffect(() => {
    const now = new Date();
    setGreeting(greetingForHour(now.getHours()));
    setDateLabel(new Intl.DateTimeFormat("es", { weekday: "long", day: "numeric", month: "long" }).format(now));
  }, []);

  return (
    <div>
      <section className="hero">
        <div className="hero-copy">
          <p className="kicker">{dateLabel || "Sala privada"} · solo tú</p>
          <h1>
            {greeting}.
            <br />
            <em>La música ya está puesta.</em>
          </h1>
          <p className="lede">
            Tu sello abre una sala sin invitados, sin anuncios y sin registro. Aquí suena música libre —Creative Commons y dominio público— más lo que tú quieras traer con un enlace.
          </p>
          <div className="hero-actions">
            {featuredTracks[0] ? (
              <button className="btn-brass" onClick={() => player.playTrack(featuredTracks[0], featuredTracks)}>
                Poner {featured?.album}
              </button>
            ) : null}
            {daily[0] ? (
              <button className="btn-ghost" onClick={() => player.playTrack(daily[0], daily)}>
                Mezcla de hoy
              </button>
            ) : null}
            <Link href="/radio" className="btn-ghost">
              Radio de la casa
            </Link>
          </div>
          <dl className="stats">
            <div>
              <dt>Piezas</dt>
              <dd>{stats.tracks}</dd>
            </div>
            <div>
              <dt>Favoritas</dt>
              <dd>{stats.favorites}</dd>
            </div>
            <div>
              <dt>Minutos</dt>
              <dd>{stats.minutes}</dd>
            </div>
            <div>
              <dt>Listas</dt>
              <dd>{stats.playlists}</dd>
            </div>
          </dl>
        </div>
        {featured ? (
          <div className="hero-art">
            <div className={`disc ${player.playing && player.current?.albumId === featured.albumId ? "spin" : ""}`} />
            <img className="hero-cover" src={featured.coverUrl} alt="" />
            <div className="hero-caption">
              <span>{featured.artist}</span>
              <strong>{featured.album}</strong>
              <p className="muted" style={{ margin: "6px 0 0" }}>
                {featured.year ? `${featured.year} · ` : ""}
                {moodMeta(featured.mood).label} · {featured.trackCount} piezas
              </p>
            </div>
          </div>
        ) : null}
      </section>

      {recent.length ? (
        <section className="section">
          <div className="section-head">
            <div>
              <p className="kicker">Retomar</p>
              <h2>Donde lo dejaste</h2>
            </div>
            <PlayAll tracks={recent} label="Seguir" />
          </div>
          <div className="scroller">
            {recent.map((track) => (
              <TrackCard key={track.id} track={track} queue={recent} />
            ))}
          </div>
        </section>
      ) : null}

      {favorites.length ? (
        <section className="section">
          <div className="section-head">
            <div>
              <p className="kicker">Solo tuyas</p>
              <h2>Favoritas</h2>
            </div>
            <Link href="/biblioteca" className="btn-ghost">
              Ver biblioteca
            </Link>
          </div>
          <div className="scroller">
            {favorites.map((track) => (
              <TrackCard key={track.id} track={track} queue={favorites} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="section">
        <div className="section-head">
          <div>
            <p className="kicker">Discos</p>
            <h2>La estantería</h2>
          </div>
          <Link href="/explorar" className="btn-ghost">
            Explorar
          </Link>
        </div>
        <div className="scroller">
          {albums.map((album) => (
            <AlbumCard
              key={album.albumId}
              album={album}
              tracks={library.filter((track) => track.albumId === album.albumId)}
            />
          ))}
        </div>
      </section>

      {daily.length ? (
        <section className="section">
          <div className="section-head">
            <div>
              <p className="kicker">Cambia cada día</p>
              <h2>Mezcla de hoy</h2>
            </div>
            <PlayAll tracks={daily} label="Poner mezcla" />
          </div>
          <div className="scroller">
            {daily.map((track) => (
              <TrackCard key={track.id} track={track} queue={daily} />
            ))}
          </div>
        </section>
      ) : null}

      {shelves.map((shelf) =>
        shelf.tracks.length ? (
          <section className="section" key={shelf.id}>
            <div className="section-head">
              <div>
                <p className="kicker">{shelf.kicker}</p>
                <h2>{shelf.title}</h2>
              </div>
              <PlayAll tracks={shelf.tracks} label="Poner estante" />
            </div>
            <div className="scroller">
              {shelf.tracks.map((track) => (
                <TrackCard key={track.id} track={track} queue={shelf.tracks} />
              ))}
            </div>
          </section>
        ) : null,
      )}

      {playlists.length ? (
        <section className="section">
          <div className="section-head">
            <div>
              <p className="kicker">Hechas para ti</p>
              <h2>Tus listas</h2>
            </div>
            <Link href="/listas" className="btn-ghost">
              Todas
            </Link>
          </div>
          <div className="plist-grid">
            {playlists.map((playlist) => (
              <PlaylistCard key={playlist.id} playlist={playlist} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}


