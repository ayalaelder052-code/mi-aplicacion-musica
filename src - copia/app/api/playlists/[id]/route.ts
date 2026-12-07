import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { playlists } from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { listPlaylists } from "@/lib/music";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Esta sala no te reconoce." }, { status: 401 });
  const { id } = await context.params;
  const playlistId = Number(id);
  const body = await request.json().catch(() => ({}));
  const name = String(body.name || "").trim().slice(0, 80);
  const description = body.description === undefined ? undefined : String(body.description).trim().slice(0, 180);
  if (name.length < 2) return NextResponse.json({ error: "El nombre es demasiado corto." }, { status: 400 });
  await db
    .update(playlists)
    .set({ name, ...(description !== undefined ? { description } : {}) })
    .where(and(eq(playlists.id, playlistId), eq(playlists.userId, user.id)));
  return NextResponse.json({ playlists: await listPlaylists(user.id) });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Esta sala no te reconoce." }, { status: 401 });
  const { id } = await context.params;
  await db.delete(playlists).where(and(eq(playlists.id, Number(id)), eq(playlists.userId, user.id)));
  return NextResponse.json({ playlists: await listPlaylists(user.id) });
}
