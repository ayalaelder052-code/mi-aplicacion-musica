"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="empty">
      <p className="kicker">Sala</p>
      <h2>Algo se trabó un momento.</h2>
      <p>La música sigue siendo tuya. Puedes reintentar.</p>
      <button className="btn-brass" onClick={reset}>
        Reintentar
      </button>
    </div>
  );
}
