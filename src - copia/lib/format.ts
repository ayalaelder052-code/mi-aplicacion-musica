import type { AlbumDTO, TrackDTO } from "./types";

export const MOODS: { id: string; label: string; kicker: string; hint: string }[] = [
  { id: "groove", label: "Vinilo", kicker: "noche", hint: "cuando la luz ya bajó" },
  { id: "jazz", label: "Jazz", kicker: "de casa", hint: "cobre, madera, un vaso" },
  { id: "latin", label: "Latino", kicker: "libre", hint: "samba y pulso de cuarto" },
  { id: "suave", label: "Suave", kicker: "sin prisa", hint: "para quedarte un rato" },
  { id: "intimo", label: "Íntimo", kicker: "cerca", hint: "casi en voz baja" },
  { id: "piano", label: "Piano", kicker: "bocetos", hint: "manos y un poco de silencio" },
  { id: "clasica", label: "Clásica", kicker: "sala", hint: "sin terciopelo de museo" },
  { id: "folk", label: "Folk", kicker: "ventana", hint: "guitarra contra el vidrio" },
  { id: "acustico", label: "Acústico", kicker: "cerca del mic", hint: "habitación pequeña" },
  { id: "hiphop", label: "Ritmo", kicker: "cintas", hint: "sample, polvo y paso" },
  { id: "experimental", label: "Extraño", kicker: "al borde", hint: "si quieres perderte" },
  { id: "propia", label: "Tuya", kicker: "enlace", hint: "lo que tú trajiste" },
];

export function moodMeta(id: string) {
  return MOODS.find((mood) => mood.id === id) ?? { id, label: "Libre", kicker: "sala", hint: "música libre" };
}

export function formatTime(sec: number) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const total = Math.floor(sec);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (hours > 0) return `${hours}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function greetingForHour(hour: number) {
  if (hour < 12) return "Buenos días";
  if (hour < 19) return "Buenas tardes";
  return "Buenas noches";
}

export function groupAlbums(list: TrackDTO[]): AlbumDTO[] {
  const map = new Map<string, AlbumDTO>();
  for (const track of list) {
    const current = map.get(track.albumId);
    if (!current) {
      map.set(track.albumId, {
        albumId: track.albumId,
        album: track.album,
        artist: track.albumArtist || track.artist,
        coverUrl: track.coverUrl,
        mood: track.mood,
        year: track.year,
        trackCount: 1,
      });
    } else {
      current.trackCount += 1;
    }
  }
  return [...map.values()];
}

export function pickDaily(list: TrackDTO[], take = 12) {
  if (list.length === 0) return [];
  const day = Math.floor(Date.now() / 86_400_000);
  const start = day % list.length;
  const mix: TrackDTO[] = [];
  for (let i = 0; i < list.length && mix.length < take; i += 1) {
    mix.push(list[(start + i * 7) % list.length]);
  }
  const seen = new Set<number>();
  return mix.filter((track) => {
    if (seen.has(track.id) || track.id === 0) return false;
    seen.add(track.id);
    return true;
  });
}

export function isSafeHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export function safeNextPath(value: string | null | undefined) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/login")) return "/";
  return value;
}
