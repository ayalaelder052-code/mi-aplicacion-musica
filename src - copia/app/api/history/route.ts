import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { listens } from "@/db/schema";
import { currentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Esta sala no te reconoce." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const trackId = Number(body.trackId);
  const seconds = Math.max(0, Math.round(Number(body.seconds) || 0));
  const listenId = Number(body.listenId);
  if (!Number.isInteger(trackId) || trackId <= 0) {
    return NextResponse.json({ error: "Pieza no válida." }, { status: 400 });
  }
  if (Number.isInteger(listenId) && listenId > 0) {
    await db
      .update(listens)
      .set({ seconds })
      .where(and(eq(listens.id, listenId), eq(listens.userId, user.id)));
    return NextResponse.json({ id: listenId });
  }
  const [row] = await db.insert(listens).values({ userId: user.id, trackId, seconds }).returning({ id: listens.id });
  return NextResponse.json({ id: row.id });
}
