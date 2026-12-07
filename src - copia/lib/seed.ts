import { sql } from "drizzle-orm";
import { db } from "@/db";
import { favorites, listens, playlistTracks, playlists, tracks, users } from "@/db/schema";
import catalogJson from "@/data/catalog.json";
import { hashPassword, OWNER } from "@/lib/session";

type CatalogItem = {
  externalId: string;
  title: string;
  artist: string;
  album: string;
  albumId: string;
  albumArtist?: string;
  mood: string;
  durationSec: number;
  audioUrl: string;
  coverUrl: string;
  license: string;
  licenseUrl: string;
  source: string;
  year: string;
};

const catalog = catalogJson as CatalogItem[];

const globalForSeed = globalThis as typeof globalThis & {
  __solaSeed?: Promise<void>;
};

async function seedOnce() {
  await db.execute(sql`select pg_advisory_lock(48151623)`);
  try {
    const existingUsers = await db.select({ id: users.id }).from(users).limit(1);
    let userId = existingUsers[0]?.id;
    if (!userId) {
      const [created] = await db
        .insert(users)
        .values({
          email: OWNER.email,
          name: OWNER.name,
          passwordHash: hashPassword(OWNER.password),
        })
        .returning({ id: users.id });
      userId = created.id;
    }

    const rows = catalog.map((item) => ({
      externalId: item.externalId,
      title: item.title,
      artist: item.artist,
      album: item.album,
      albumId: item.albumId,
      albumArtist: item.albumArtist || item.artist,
      mood: item.mood,
      durationSec: item.durationSec || 0,
      audioUrl: item.audioUrl,
      coverUrl: item.coverUrl,
      license: item.license,
      licenseUrl: item.licenseUrl,
      source: item.source,
      year: item.year || "",
    }));

    if (rows.length) {
      await db.insert(tracks).values(rows).onConflictDoNothing();
    }

    const owned = await db.select({ id: playlists.id }).from(playlists).limit(1);
    if (owned.length > 0) return;

    const library = await db
      .select({
        id: tracks.id,
        externalId: tracks.externalId,
        mood: tracks.mood,
        durationSec: tracks.durationSec,
      })
      .from(tracks);

    const byMood = (mood: string) => library.filter((track) => track.mood === mood);

    const presets = [
      {
        name: "Noches de vinilo",
        description: "Groove para cuando la casa ya se quedó quieta.",
        coverMood: "groove",
        picks: byMood("groove").slice(0, 8),
      },
      {
        name: "Para no salir",
        description: "Suave, íntimo y un poco de piano. Quédate.",
        coverMood: "intimo",
        picks: [...byMood("suave"), ...byMood("intimo"), ...byMood("piano"), ...byMood("acustico")].slice(0, 10),
      },
      {
        name: "Latino de casa",
        description: "Samba y pulso libre, sin salir del cuarto.",
        coverMood: "latin",
        picks: byMood("latin").slice(0, 8),
      },
    ];

    for (const preset of presets) {
      const [playlist] = await db
        .insert(playlists)
        .values({
          userId,
          name: preset.name,
          description: preset.description,
          coverMood: preset.coverMood,
        })
        .returning({ id: playlists.id });
      if (preset.picks.length) {
        await db.insert(playlistTracks).values(
          preset.picks.map((track, index) => ({
            playlistId: playlist.id,
            trackId: track.id,
            position: index,
          })),
        );
      }
    }

    const loved = [...byMood("jazz").slice(0, 3), ...byMood("intimo").slice(0, 2), ...byMood("piano").slice(0, 2)];
    if (loved.length) {
      await db.insert(favorites).values(loved.map((track) => ({ userId, trackId: track.id }))).onConflictDoNothing();
      const now = Date.now();
      await db.insert(listens).values(
        loved.map((track, index) => ({
          userId,
          trackId: track.id,
          seconds: Math.max(30, Math.round(track.durationSec * 0.62)),
          playedAt: new Date(now - (loved.length - index) * 1000 * 60 * 48),
        })),
      );
    }
  } finally {
    await db.execute(sql`select pg_advisory_unlock(48151623)`);
  }
}

export function ensureSeed() {
  if (!globalForSeed.__solaSeed) {
    globalForSeed.__solaSeed = seedOnce().catch((error) => {
      globalForSeed.__solaSeed = undefined;
      throw error;
    });
  }
  return globalForSeed.__solaSeed;
}
