import { NextResponse } from "next/server";
import { db } from "@/db";
import { playlists } from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { listPlaylists } from "@/lib/music";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Esta sala no te reconoce." }, { status: 401 });
  const items = await listPlaylists(user.id);
  return NextResponse.json({ playlists: items });
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Esta sala no te reconoce." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const name = String(body.name || "").trim().slice(0, 80);
  const description = String(body.description || "").trim().slice(0, 180);
  const coverMood = String(body.coverMood || "brass").slice(0, 40);
  if (name.length < 2) return NextResponse.json({ error: "Ponle un nombre a la lista." }, { status: 400 });
  const [created] = await db
    .insert(playlists)
    .values({ userId: user.id, name, description, coverMood })
    .returning({ id: playlists.id });
  const items = await listPlaylists(user.id);
  return NextResponse.json({ id: created.id, playlists: items });
}
