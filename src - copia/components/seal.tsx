"use client";

import { useEffect, useState } from "react";

export function Seal({
  size = 54,
  version = 0,
  className = "mark",
}: {
  size?: number;
  version?: number;
  className?: string;
}) {
  const [src, setSrc] = useState(`/api/brand?v=${version}`);
  useEffect(() => {
    setSrc(`/api/brand?v=${version}`);
  }, [version]);
  return (
    <img
      src={src}
      alt="Sello SOLA"
      className={className}
      width={size}
      height={size}
      onError={() => setSrc("/brand/logo.jpg")}
    />
  );
}

export function SealUpload({ onChange }: { onChange: (version: number) => void }) {
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);

  async function upload(file: File | undefined) {
    if (!file) return;
    setPending(true);
    setNote("");
    const body = new FormData();
    body.set("logo", file);
    const response = await fetch("/api/brand", { method: "POST", body });
    const data = await response.json().catch(() => ({}));
    setPending(false);
    if (!response.ok) {
      setNote(data.error || "No se pudo guardar el sello.");
      return;
    }
    onChange(data.version || Date.now());
    setNote("Sello actualizado.");
  }

  return (
    <label className="btn-ghost" style={{ cursor: "pointer" }}>
      {pending ? "Guardando sello…" : "Cambiar mi logo"}
      <input
        type="file"
        accept="image/png,image/jpeg,image/webp"
        hidden
        onChange={(event) => upload(event.target.files?.[0])}
      />
      {note ? <span className="muted" style={{ marginLeft: 8 }}>{note}</span> : null}
    </label>
  );
}
