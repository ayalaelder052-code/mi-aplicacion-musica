import Link from "next/link";

export default function NotFound() {
  return (
    <div className="empty">
      <p className="kicker">404</p>
      <h2>Esa pieza no está en la sala.</h2>
      <Link href="/" className="btn-brass">
        Volver
      </Link>
    </div>
  );
}
