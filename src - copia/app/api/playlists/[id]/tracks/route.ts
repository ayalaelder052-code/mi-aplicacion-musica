import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { playlistTracks, playlists } from "@/db/schema";
import { currentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

async function owns(userId: number, playlistId: number) {
  const [row] = await db
    .select({ id: playlists.id })
    .from(playlists)
    .where(and(eq(playlists.id, playlistId), eq(playlists.userId, userId)))
    .limit(1);
  return Boolean(row);
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Esta sala no te reconoce." }, { status: 401 });
  const { id } = await context.params;
  const playlistId = Number(id);
  if (!(await owns(user.id, playlistId))) {
    return NextResponse.json({ error: "Esa lista no es tuya." }, { status: 404 });
  }
  const body = await request.json().catch(() => ({}));
  const trackId = Number(body.trackId);
  if (!Number.isInteger(trackId) || trackId <= 0) {
    return NextResponse.json({ error: "Pieza no válida." }, { status: 400 });
  }
  const [maxRow] = await db
    .select({ max: sql<number>`coalesce(max(${playlistTracks.position}), -1)::int` })
    .from(playlistTracks)
    .where(eq(playlistTracks.playlistId, playlistId));
  await db
    .insert(playlistTracks)
    .values({ playlistId, trackId, position: Number(maxRow?.max ?? -1) + 1 })
    .onConflictDoNothing();
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Esta sala no te reconoce." }, { status: 401 });
  const { id } = await context.params;
  const playlistId = Number(id);
  if (!(await owns(user.id, playlistId))) {
    return NextResponse.json({ error: "Esa lista no es tuya." }, { status: 404 });
  }
  const trackId = Number(new URL(request.url).searchParams.get("trackId"));
  await db
    .delete(playlistTracks)
    .where(and(eq(playlistTracks.playlistId, playlistId), eq(playlistTracks.trackId, trackId)));
  return NextResponse.json({ ok: true });
}
