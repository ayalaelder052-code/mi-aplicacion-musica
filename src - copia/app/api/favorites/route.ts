import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { favorites } from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { getFavoriteIds } from "@/lib/music";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Esta sala no te reconoce." }, { status: 401 });
  const ids = await getFavoriteIds(user.id);
  return NextResponse.json({ ids });
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Esta sala no te reconoce." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const trackId = Number(body.trackId);
  if (!Number.isInteger(trackId) || trackId <= 0) {
    return NextResponse.json({ error: "Pieza no válida." }, { status: 400 });
  }
  const existing = await db
    .select()
    .from(favorites)
    .where(and(eq(favorites.userId, user.id), eq(favorites.trackId, trackId)))
    .limit(1);
  if (existing.length) {
    await db.delete(favorites).where(and(eq(favorites.userId, user.id), eq(favorites.trackId, trackId)));
  } else {
    await db.insert(favorites).values({ userId: user.id, trackId }).onConflictDoNothing();
  }
  const ids = await getFavoriteIds(user.id);
  return NextResponse.json({ ids, saved: existing.length === 0 });
}
