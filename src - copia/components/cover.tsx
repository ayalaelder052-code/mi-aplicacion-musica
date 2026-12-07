"use client";

import { useState } from "react";

export function Cover({ src, title, className = "" }: { src?: string; title: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className={`cover fallback ${className}`} aria-hidden>
        <span>{title.trim().slice(0, 1).toUpperCase() || "S"}</span>
      </div>
    );
  }
  return <img src={src} alt="" className={`cover ${className}`} onError={() => setFailed(true)} />;
}
