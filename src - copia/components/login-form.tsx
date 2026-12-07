"use client";

import { useState } from "react";
import { OWNER } from "@/lib/owner";
import { safeNextPath } from "@/lib/format";
import { Seal } from "@/components/seal";

export function LoginForm({ nextPath }: { nextPath?: string }) {
  const [email, setEmail] = useState(OWNER.email);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [showKey, setShowKey] = useState(true);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(data.error || "Esta sala no te reconoce.");
      setPending(false);
      return;
    }
    window.location.href = safeNextPath(nextPath);
  }

  return (
    <div className="login-screen">
      <section className="login-visual">
        <div>
          <Seal size={92} className="seal" />
          <p className="kicker" style={{ marginTop: 18 }}>
            SOLA · sello privado
          </p>
        </div>
        <div>
          <h1>
            Entra.
            <br />
            <em>Nadie más.</em>
          </h1>
          <p className="lede">Una sala de música con una sola llave. Sin invitados, sin registro y sin anuncios.</p>
        </div>
      </section>
      <section className="login-panel">
        <form className="login-card" onSubmit={submit}>
          <Seal size={92} className="seal" />
          <h2>Tu sala</h2>
          <p className="muted">Esta puerta no crea cuentas. Si la llave no es tuya, no abre.</p>
          <div className="ticket">
            <small>Acceso único</small>
            <button type="button" className="btn-ghost" onClick={() => setShowKey((value) => !value)}>
              {showKey ? "Ocultar" : "Ver llave"}
            </button>
            <div>
              <span className="muted">Correo</span>
              <div>
                <code>{showKey ? OWNER.email : "••••••••••••"}</code>
              </div>
            </div>
            <div>
              <span className="muted">Clave</span>
              <div>
                <code>{showKey ? OWNER.password : "••••••••••"}</code>
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              setEmail(OWNER.email);
              setPassword(OWNER.password);
            }}
          >
            Usar mi llave
          </button>
          <div className="field" style={{ marginTop: 16 }}>
            <span>Correo</span>
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>
          <div className="field">
            <span>Clave</span>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>
          {error ? <p className="form-error">{error}</p> : null}
          <button className="btn-brass" type="submit" disabled={pending} style={{ width: "100%" }}>
            {pending ? "Abriendo…" : "Abrir la sala"}
          </button>
        </form>
      </section>
    </div>
  );
}
