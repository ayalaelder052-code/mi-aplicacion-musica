"use client";

import type { TrackDTO } from "@/lib/types";
import { MOODS, moodMeta } from "@/lib/format";
import { usePlayer } from "@/components/player";

export function RadioView({ tracks, daily }: { tracks: TrackDTO[]; daily: TrackDTO[] }) {
  const player = usePlayer();

  function playMood(mood: string, list: TrackDTO[]) {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    if (copy[0]) player.playTrack(copy[0], copy);
  }

  const tiles = [
    { id: "hoy", label: "Hoy", title: "Mezcla de la casa", hint: "una vuelta distinta cada día", tracks: daily, className: "mood-brass" },
    ...MOODS.map((mood) => ({
      id: mood.id,
      label: mood.kicker,
      title: mood.label,
      hint: mood.hint,
      tracks: tracks.filter((track) => track.mood === mood.id),
      className: `mood-${mood.id}`,
    })),
  ].filter((tile) => tile.tracks.length);

  return (
    <div>
      <header className="page-head">
        <div>
          <p className="kicker">Radio</p>
          <h1>Pon el cuarto a sonar.</h1>
          <p className="lede">Elige un clima. La sala arma una cola y no te pregunta más. {player.playing ? "Ya hay algo en el aire." : "Todavía está en silencio."}</p>
        </div>
      </header>
      <div className="mood-mosaic">
        {tiles.map((tile) => (
          <button key={tile.id} className={`mood-tile ${tile.className}`} onClick={() => playMood(tile.id, tile.tracks)}>
            <span>{tile.label}</span>
            <div>
              <strong>{tile.title}</strong>
              <em>{tile.hint}</em>
              <p>{tile.tracks.length} piezas</p>
            </div>
          </button>
        ))}
      </div>
      <p className="license-note">
        Clima actual de la pieza: {player.current ? moodMeta(player.current.mood).label : "ninguno"}. Las radios usan solo el catálogo libre de tu sala.
      </p>
    </div>
  );
}
