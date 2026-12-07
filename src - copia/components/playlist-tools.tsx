"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { TrackDTO } from "@/lib/types";
import { PlayAll, TrackRow } from "@/components/pieces";

export function PlaylistTools({
  id,
  name,
  description,
}: {
  id: number;
  name: string;
  description: string;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [nextName, setNextName] = useState(name);
  const [nextDescription, setNextDescription] = useState(description);

  async function save() {
    await fetch(`/api/playlists/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: nextName, description: nextDescription }),
    });
    setEditing(false);
    router.refresh();
  }

  async function remove() {
    await fetch(`/api/playlists/${id}`, { method: "DELETE" });
    router.push("/listas");
    router.refresh();
  }

  if (!editing) {
    return (
      <div className="row-actions">
        <button className="btn-ghost" onClick={() => setEditing(true)}>
          Renombrar
        </button>
        <button className="btn-danger" onClick={remove}>
          Borrar lista
        </button>
      </div>
    );
  }

  return (
    <div className="form-card" style={{ marginTop: 12 }}>
      <div className="field">
        <span>Nombre</span>
        <input value={nextName} onChange={(event) => setNextName(event.target.value)} />
      </div>
      <div className="field">
        <span>Nota</span>
        <textarea value={nextDescription} onChange={(event) => setNextDescription(event.target.value)} />
      </div>
      <div className="row-actions">
        <button className="btn-brass" onClick={save}>
          Guardar
        </button>
        <button className="btn-ghost" onClick={() => setEditing(false)}>
          Cancelar
        </button>
      </div>
    </div>
  );
}

export function PlaylistTrackList({ playlistId, tracks }: { playlistId: number; tracks: TrackDTO[] }) {
  const router = useRouter();
  if (!tracks.length) {
    return (
      <div className="empty">
        <h2>Esta lista está vacía.</h2>
        <p>Desde cualquier pieza, el botón + la deja aquí.</p>
      </div>
    );
  }
  return (
    <div>
      <PlayAll tracks={tracks} label="Poner lista" />
      <div className="track-list" style={{ marginTop: 14 }}>
        {tracks.map((track, index) => (
          <TrackRow
            key={track.id}
            track={track}
            queue={tracks}
            index={index}
            onRemove={async () => {
              await fetch(`/api/playlists/${playlistId}/tracks?trackId=${track.id}`, { method: "DELETE" });
              router.refresh();
            }}
          />
        ))}
      </div>
    </div>
  );
}
