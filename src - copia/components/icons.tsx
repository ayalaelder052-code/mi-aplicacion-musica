export function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const props = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  switch (name) {
    case "home":
      return <svg {...props}><path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z" /></svg>;
    case "compass":
      return <svg {...props}><circle cx="12" cy="12" r="9" /><path d="m14.8 9.2-1.3 4.3-4.3 1.3 1.3-4.3z" /></svg>;
    case "library":
      return <svg {...props}><path d="M6 4h3v16H6zM11 4h3v16h-3zM16 7h3v13h-3z" /></svg>;
    case "list":
      return <svg {...props}><path d="M8 7h12M8 12h12M8 17h12" /><path d="M4 7h.01M4 12h.01M4 17h.01" /></svg>;
    case "radio":
      return <svg {...props}><path d="M5 10h14v9H5z" /><path d="M8 7.5 16 4" /><circle cx="9" cy="14.5" r="1.2" fill="currentColor" stroke="none" /><path d="M13 13.2h4M13 16h3" /></svg>;
    case "search":
      return <svg {...props}><circle cx="11" cy="11" r="6" /><path d="m16 16 4 4" /></svg>;
    case "play":
      return <svg {...props} fill="currentColor" stroke="none"><path d="M8 5.5v13l11-6.5z" /></svg>;
    case "pause":
      return <svg {...props} fill="currentColor" stroke="none"><path d="M7 5h3.2v14H7zM13.8 5H17v14h-3.2z" /></svg>;
    case "next":
      return <svg {...props} fill="currentColor" stroke="none"><path d="M5 6v12l8-6zM16 6h2.2v12H16z" /></svg>;
    case "prev":
      return <svg {...props} fill="currentColor" stroke="none"><path d="M19 6v12l-8-6zM5.8 6H8v12H5.8z" /></svg>;
    case "heart":
      return <svg {...props}><path d="M12 19s-7-4.4-7-9a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 4.6-7 9-7 9z" /></svg>;
    case "heart-fill":
      return <svg {...props} fill="currentColor" stroke="none"><path d="M12 19s-7-4.4-7-9a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 4.6-7 9-7 9z" /></svg>;
    case "plus":
      return <svg {...props}><path d="M12 5v14M5 12h14" /></svg>;
    case "close":
      return <svg {...props}><path d="m6 6 12 12M18 6 6 18" /></svg>;
    case "logout":
      return <svg {...props}><path d="M10 7V5H5v14h5v-2" /><path d="M10 12h9M16 9l3 3-3 3" /></svg>;
    case "expand":
      return <svg {...props}><path d="M8 4H4v4M16 4h4v4M8 20H4v-4M20 16v4h-4" /></svg>;
    case "queue":
      return <svg {...props}><path d="M4 7h10M4 12h10M4 17h6M16 10v8M16 14l-2.2-2M16 14l2.2-2" /></svg>;
    case "shuffle":
      return <svg {...props}><path d="M16 5h4v4M4 7c4 0 5 4 8 5 2 .7 4 1 4 1M16 19h4v-4M4 17c4 0 5-4 8-5" /></svg>;
    case "repeat":
      return <svg {...props}><path d="M17 3v4h-4" /><path d="M7 21v-4h4" /><path d="M7 7a6 6 0 0 1 10-2l4 2M17 17a6 6 0 0 1-10 2l-4-2" /></svg>;
    case "volume":
      return <svg {...props}><path d="M4 10h3l4-3v10l-4-3H4zM15 9.5a3.5 3.5 0 0 1 0 5" /></svg>;
    default:
      return null;
  }
}
