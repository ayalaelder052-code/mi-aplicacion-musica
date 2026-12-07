import type { TrackDTO } from "@/lib/types";

type ArchiveDoc = {
  identifier?: string;
  title?: string;
  creator?: string | string[];
  licenseurl?: string;
};

type ArchiveFile = {
  name?: string;
  format?: string;
  title?: string;
  creator?: string | string[];
  artist?: string | string[];
  length?: string | number;
  album?: string;
};

const cache = new Map<string, { at: number; tracks: TrackDTO[] }>();
const UA = "SolaPersonalMusic/1.0 (sala privada; musica libre)";

function first(value: string | string[] | undefined) {
  if (Array.isArray(value)) return value[0] || "";
  return value || "";
}

function licenseLabel(url: string) {
  const value = url.toLowerCase();
  if (value.includes("publicdomain") || value.includes("/zero/")) return "Dominio público";
  if (value.includes("creativecommons.org")) {
    const part = value.split("licenses/")[1]?.split("/")[0] || "by";
    return `CC ${part.toUpperCase()}`;
  }
  return "";
}

function isFreeLicense(url: string) {
  const value = url.toLowerCase();
  return value.includes("creativecommons.org") || value.includes("publicdomain") || value.includes("/zero/");
}

function parseLength(value: string | number | undefined) {
  if (typeof value === "number") return Math.round(value);
  if (!value) return 0;
  if (value.includes(":")) {
    const parts = value.split(":").map(Number);
    if (parts.some((part) => Number.isNaN(part))) return 0;
    if (parts.length === 2) return Math.round(parts[0] * 60 + parts[1]);
    if (parts.length === 3) return Math.round(parts[0] * 3600 + parts[1] * 60 + parts[2]);
  }
  const asNumber = Number(value);
  return Number.isFinite(asNumber) ? Math.round(asNumber) : 0;
}

function cleanTitle(title: string) {
  return title
    .replace(/\.(mp3|flac|ogg)$/i, "")
    .replace(/_/g, " ")
    .replace(/^\d+\s*[-.]\s*/, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchJson(url: string, ms = 9000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`Archivo ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function searchArchive(raw: string): Promise<TrackDTO[]> {
  const query = raw.replace(/[+\-&|!(){}[\]^"~*?:\\/]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  if (query.length < 2) return [];
  const key = query.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 1000 * 60 * 10) return hit.tracks;

  const params = new URLSearchParams();
  params.set("q", `mediatype:audio AND format:MP3 AND (${query})`);
  params.append("fl[]", "identifier");
  params.append("fl[]", "title");
  params.append("fl[]", "creator");
  params.append("fl[]", "licenseurl");
  params.append("sort[]", "downloads desc");
  params.set("rows", "8");
  params.set("page", "1");
  params.set("output", "json");

  const search = await fetchJson(`https://archive.org/advancedsearch.php?${params.toString()}`);
  const docs = ((search?.response?.docs || []) as ArchiveDoc[]).filter((doc) => doc.identifier && isFreeLicense(doc.licenseurl || ""));
  const tracks: TrackDTO[] = [];

  await Promise.all(
    docs.slice(0, 5).map(async (doc) => {
      try {
        const meta = await fetchJson(`https://archive.org/metadata/${encodeURIComponent(doc.identifier!)}`, 8000);
        const licenseUrl = String(meta?.metadata?.licenseurl || doc.licenseurl || "");
        if (!isFreeLicense(licenseUrl)) return;
        const album = String(meta?.metadata?.title || doc.title || doc.identifier);
        const albumArtist = first(meta?.metadata?.creator) || first(doc.creator) || "Artista libre";
        const year = String(meta?.metadata?.year || meta?.metadata?.date || "").slice(0, 4);
        const files = ((meta?.files || []) as ArchiveFile[])
          .filter((file) => file.name && String(file.format || "").toUpperCase().includes("MP3"))
          .filter((file) => !String(file.name).toLowerCase().includes("64kb"))
          .filter((file) => !String(file.format).includes("64Kbps"))
          .slice(0, 3);
        for (const file of files) {
          const name = file.name!;
          const title = cleanTitle(String(file.title || name));
          const artist = first(file.creator) || first(file.artist) || albumArtist;
          tracks.push({
            id: 0,
            externalId: `${doc.identifier}::${name}`,
            title: title || name,
            artist: artist || "Artista libre",
            album: album.replace(/\[[^\]]+\]/g, "").trim() || album,
            albumId: doc.identifier!,
            albumArtist,
            mood: "archivo",
            durationSec: parseLength(file.length),
            audioUrl: `https://archive.org/download/${encodeURIComponent(doc.identifier!)}/${encodeURIComponent(name)}`,
            coverUrl: `https://archive.org/services/img/${encodeURIComponent(doc.identifier!)}`,
            license: licenseLabel(licenseUrl) || "Libre",
            licenseUrl,
            source: "Internet Archive",
            year,
          });
        }
      } catch {
        // Un disco lento no debería tumbar la búsqueda.
      }
    }),
  );

  const limited = tracks.slice(0, 15);
  cache.set(key, { at: Date.now(), tracks: limited });
  return limited;
}
