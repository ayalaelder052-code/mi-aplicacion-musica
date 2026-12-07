import { and, asc, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { favorites, listens, playlistTracks, playlists, tracks } from "@/db/schema";
import { groupAlbums, isSafeHttpUrl, pickDaily } from "@/lib/format";
import type { AlbumDTO, HistoryItem, PlaylistDTO, TrackDTO } from "@/lib/types";

type TrackRow = typeof tracks.$inferSelect;

export function toDTO(row: TrackRow): TrackDTO {
  return {
    id: row.id,
    externalId: row.externalId,
    title: row.title,
    artist: row.artist,
    album: row.album,
    albumId: row.albumId,
    albumArtist: row.albumArtist || row.artist,
    mood: row.mood,
    durationSec: row.durationSec,
    audioUrl: row.audioUrl,
    coverUrl: row.coverUrl,
    license: row.license,
    licenseUrl: row.licenseUrl,
    source: row.source,
    year: row.year,
  };
}

export async function getAllTracks() {
  const rows = await db.select().from(tracks).orderBy(asc(tracks.id));
  return rows.map(toDTO);
}

export async function getFavoriteIds(userId: number) {
  const rows = await db.select({ trackId: favorites.trackId }).from(favorites).where(eq(favorites.userId, userId));
  return rows.map((row) => row.trackId);
}

export async function listPlaylists(userId: number): Promise<PlaylistDTO[]> {
  const owned = await db
    .select()
    .from(playlists)
    .where(eq(playlists.userId, userId))
    .orderBy(desc(playlists.createdAt));
  if (!owned.length) return [];

  const links = await db
    .select({
      playlistId: playlistTracks.playlistId,
      coverUrl: tracks.coverUrl,
      position: playlistTracks.position,
    })
    .from(playlistTracks)
    .innerJoin(tracks, eq(tracks.id, playlistTracks.trackId))
    .orderBy(asc(playlistTracks.position));

  const counts = new Map<number, number>();
  const covers = new Map<number, string>();
  for (const link of links) {
    counts.set(link.playlistId, (counts.get(link.playlistId) ?? 0) + 1);
    if (!covers.has(link.playlistId) && link.coverUrl) covers.set(link.playlistId, link.coverUrl);
  }

  return owned.map((playlist) => ({
    id: playlist.id,
    name: playlist.name,
    description: playlist.description,
    coverMood: playlist.coverMood,
    trackCount: counts.get(playlist.id) ?? 0,
    coverUrl: covers.get(playlist.id) ?? null,
    createdAt: playlist.createdAt.toISOString(),
  }));
}

export async function getHome(userId: number) {
  const library = await getAllTracks();
  const favoriteIds = await getFavoriteIds(userId);
  const favSet = new Set(favoriteIds);
  const ownedPlaylists = await listPlaylists(userId);
  const albums = groupAlbums(library);
  const day = Math.floor(Date.now() / 86_400_000);
  const featured = albums[day % Math.max(albums.length, 1)];
  const recent = await getHistory(userId, 12);

  const [listenAgg] = await db
    .select({
      seconds: sql<number>`coalesce(sum(${listens.seconds}), 0)::int`,
      count: sql<number>`count(*)::int`,
    })
    .from(listens)
    .where(eq(listens.userId, userId));

  const shelf = (mood: string, take: number) => library.filter((track) => track.mood === mood).slice(0, take);

  return {
    stats: {
      tracks: library.length,
      favorites: favoriteIds.length,
      playlists: ownedPlaylists.length,
      listens: Number(listenAgg?.count ?? 0),
      minutes: Math.round(Number(listenAgg?.seconds ?? 0) / 60),
    },
    favoriteIds,
    favorites: library.filter((track) => favSet.has(track.id)).slice(0, 8),
    recent: recent.map((item) => item.track),
    featured,
    featuredTracks: featured ? library.filter((track) => track.albumId === featured.albumId) : [],
    albums,
    daily: pickDaily(library, 12),
    shelves: [
      { id: "groove", title: "Noche de vinilo", kicker: "Groove", tracks: shelf("groove", 10) },
      { id: "jazz", title: "Jazz de casa", kicker: "Cobre", tracks: shelf("jazz", 10) },
      { id: "latin", title: "Latino libre", kicker: "Pulso", tracks: shelf("latin", 10) },
      { id: "folk", title: "Folk de cuarto", kicker: "Ventana", tracks: shelf("folk", 10) },
      { id: "clasica", title: "Clásica sin prisa", kicker: "Sala", tracks: shelf("clasica", 8) },
      { id: "piano", title: "Piano y bocetos", kicker: "Manos", tracks: [...shelf("piano", 6), ...shelf("intimo", 4)] },
    ],
    playlists: ownedPlaylists,
    library,
  };
}

export async function getAlbum(albumId: string) {
  const rows = await db.select().from(tracks).where(eq(tracks.albumId, albumId)).orderBy(asc(tracks.id));
  const list = rows.map(toDTO);
  if (!list.length) return null;
  const album: AlbumDTO = {
    albumId,
    album: list[0].album,
    artist: list[0].albumArtist || list[0].artist,
    coverUrl: list[0].coverUrl,
    mood: list[0].mood,
    year: list[0].year,
    trackCount: list.length,
  };
  return { album, tracks: list };
}

export async function getPlaylistDetail(userId: number, playlistId: number) {
  const [playlist] = await db
    .select()
    .from(playlists)
    .where(and(eq(playlists.id, playlistId), eq(playlists.userId, userId)))
    .limit(1);
  if (!playlist) return null;
  const rows = await db
    .select({ track: tracks, position: playlistTracks.position })
    .from(playlistTracks)
    .innerJoin(tracks, eq(tracks.id, playlistTracks.trackId))
    .where(eq(playlistTracks.playlistId, playlistId))
    .orderBy(asc(playlistTracks.position), asc(tracks.id));
  return {
    playlist: {
      id: playlist.id,
      name: playlist.name,
      description: playlist.description,
      coverMood: playlist.coverMood,
      trackCount: rows.length,
      coverUrl: rows[0]?.track.coverUrl ?? null,
      createdAt: playlist.createdAt.toISOString(),
    } satisfies PlaylistDTO,
    tracks: rows.map((row) => toDTO(row.track)),
  };
}

export async function getHistory(userId: number, limit = 40): Promise<HistoryItem[]> {
  const rows = await db
    .select({
      track: tracks,
      playedAt: listens.playedAt,
      seconds: listens.seconds,
    })
    .from(listens)
    .innerJoin(tracks, eq(tracks.id, listens.trackId))
    .where(eq(listens.userId, userId))
    .orderBy(desc(listens.playedAt))
    .limit(limit);
  const seen = new Set<number>();
  const items: HistoryItem[] = [];
  for (const row of rows) {
    if (seen.has(row.track.id)) continue;
    seen.add(row.track.id);
    items.push({
      track: toDTO(row.track),
      playedAt: row.playedAt.toISOString(),
      seconds: row.seconds,
    });
  }
  return items;
}

export async function searchLocal(query: string) {
  const q = `%${query.trim()}%`;
  const rows = await db
    .select()
    .from(tracks)
    .where(or(ilike(tracks.title, q), ilike(tracks.artist, q), ilike(tracks.album, q), ilike(tracks.mood, q)))
    .orderBy(asc(tracks.title))
    .limit(40);
  return rows.map(toDTO);
}

export type IncomingTrack = {
  externalId?: string;
  title?: string;
  artist?: string;
  album?: string;
  albumId?: string;
  albumArtist?: string;
  mood?: string;
  durationSec?: number;
  audioUrl?: string;
  coverUrl?: string;
  license?: string;
  licenseUrl?: string;
  source?: string;
  year?: string;
};

export async function upsertTrack(input: IncomingTrack, sourceFallback = "Internet Archive") {
  const title = (input.title || "").trim().slice(0, 180);
  const artist = (input.artist || "").trim().slice(0, 140);
  const audioUrl = (input.audioUrl || "").trim();
  if (!title || !artist || !isSafeHttpUrl(audioUrl)) {
    throw new Error("Faltan título, artista o un enlace de audio válido.");
  }
  const coverUrl = input.coverUrl && isSafeHttpUrl(input.coverUrl) ? input.coverUrl : "/brand/logo.jpg";
  const externalId = (input.externalId || `propia:${crypto.randomUUID()}`).slice(0, 240);
  const values = {
    externalId,
    title,
    artist,
    album: (input.album || "Pieza suelta").trim().slice(0, 180),
    albumId: (input.albumId || externalId).slice(0, 180),
    albumArtist: (input.albumArtist || artist).slice(0, 140),
    mood: (input.mood || "propia").slice(0, 40),
    durationSec: Math.max(0, Math.round(Number(input.durationSec) || 0)),
    audioUrl,
    coverUrl,
    license: (input.license || "Tu enlace").slice(0, 80),
    licenseUrl: input.licenseUrl && isSafeHttpUrl(input.licenseUrl) ? input.licenseUrl : "",
    source: (input.source || sourceFallback).slice(0, 80),
    year: (input.year || "").slice(0, 8),
  };
  const [row] = await db
    .insert(tracks)
    .values(values)
    .onConflictDoUpdate({
      target: tracks.externalId,
      set: {
        title: values.title,
        artist: values.artist,
        album: values.album,
        audioUrl: values.audioUrl,
        coverUrl: values.coverUrl,
        license: values.license,
        licenseUrl: values.licenseUrl,
      },
    })
    .returning();
  return toDTO(row);
}
