"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { PlayerDock, usePlayer } from "@/components/player";
import { Seal, SealUpload } from "@/components/seal";

const links = [
  { href: "/", label: "Sala", icon: "home" },
  { href: "/explorar", label: "Explorar", icon: "compass" },
  { href: "/radio", label: "Radio", icon: "radio" },
  { href: "/biblioteca", label: "Biblioteca", icon: "library" },
  { href: "/listas", label: "Listas", icon: "list" },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const player = usePlayer();
  const [logoVersion, setLogoVersion] = useState(0);
  if (path === "/login") return <>{children}</>;

  async function logout() {
    if (player.playing) player.toggle();
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  return (
    <div className="app">
      <aside className="rail">
        <Link href="/" className="brand">
          <Seal size={54} version={logoVersion} />
          <div className="brand-copy">
            <strong>SOLA</strong>
            <span>sala privada</span>
          </div>
        </Link>
        <nav>
          {links.map((link) => {
            const on = link.href === "/" ? path === "/" : path.startsWith(link.href);
            return (
              <Link key={link.href} href={link.href} className={`nav-link ${on ? "on" : ""}`}>
                <Icon name={link.icon} />
                <span>{link.label}</span>
                {on && player.playing && link.href === "/ahora" ? null : null}
              </Link>
            );
          })}
          <Link href="/ahora" className={`nav-link ${path === "/ahora" ? "on" : ""}`}>
            {player.playing ? <span className="eq"><i /><i /><i /></span> : <Icon name="expand" />}
            <span>Ahora</span>
          </Link>
        </nav>
        <div className="rail-foot">
          <div className="you-chip">
            <Seal size={36} version={logoVersion} />
            <div>
              <strong>Tú</strong>
              <span>único acceso</span>
            </div>
          </div>
          <SealUpload onChange={setLogoVersion} />
          <button className="btn-ghost" onClick={logout}>
            <Icon name="logout" size={16} /> Cerrar la sala
          </button>
          <Link href="/creditos" className="credit-link">
            Créditos y licencias
          </Link>
        </div>
      </aside>
      <div className="stage">
        <header className="topbar">
          <form action="/explorar" className="search">
            <Icon name="search" size={16} />
            <input name="q" placeholder="Busca artista, álbum o pieza" aria-label="Buscar" />
          </form>
          <div className="top-you">
            <Seal size={34} version={logoVersion} />
            <div>
              <strong>Tu sello</strong>
              <span>nadie más entra</span>
            </div>
          </div>
        </header>
        <main className="main">{children}</main>
      </div>
      <nav className="mobile-nav">
        {links.map((link) => {
          const on = link.href === "/" ? path === "/" : path.startsWith(link.href);
          return (
            <Link key={link.href} href={link.href} className={on ? "on" : ""}>
              {link.label}
            </Link>
          );
        })}
      </nav>
      <PlayerDock />
    </div>
  );
}
