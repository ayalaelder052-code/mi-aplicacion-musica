"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MOODS } from "@/lib/format";

export function PlaylistCreator() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [coverMood, setCoverMood] = useState("brass");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    const response = await fetch("/api/playlists", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, description, coverMood }),
    });
    const data = await response.json().catch(() => ({}));
    setPending(false);
    if (!response.ok) {
      setError(data.error || "No se pudo crear.");
      return;
    }
    router.push(`/listas/${data.id}`);
    router.refresh();
  }

  return (
    <form className="form-card" onSubmit={submit}>
      <p className="kicker">Nueva</p>
      <h2>Armar una lista</h2>
      <div className="field">
        <span>Nombre</span>
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Para la madrugada" required />
      </div>
      <div className="field">
        <span>Nota</span>
        <textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Solo tú sabes por qué." />
      </div>
      <div className="field">
        <span>Color</span>
        <select value={coverMood} onChange={(event) => setCoverMood(event.target.value)} className="inline-input">
          <option value="brass">Latón</option>
          {MOODS.map((mood) => (
            <option key={mood.id} value={mood.id}>
              {mood.label}
            </option>
          ))}
        </select>
      </div>
      {error ? <p className="form-error">{error}</p> : null}
      <button className="btn-brass" disabled={pending}>
        {pending ? "Creando…" : "Crear lista"}
      </button>
    </form>
  );
}
