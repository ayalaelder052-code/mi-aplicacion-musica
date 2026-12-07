import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { tracks } from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { getAllTracks, upsertTrack } from "@/lib/music";
import { pickDaily } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Esta sala no te reconoce." }, { status: 401 });
  const pick = new URL(request.url).searchParams.get("pick");
  const library = await getAllTracks();
  if (pick === "daily") return NextResponse.json({ tracks: pickDaily(library, 16) });
  return NextResponse.json({ tracks: library });
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Esta sala no te reconoce." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  try {
    const source = body.mode === "propia" ? "Tu enlace" : body.source || "Internet Archive";
    const track = await upsertTrack(
      {
        ...body,
        mood: body.mode === "propia" ? "propia" : body.mood,
        license: body.mode === "propia" ? "Tu enlace" : body.license,
        source,
      },
      source,
    );
    return NextResponse.json({ track });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo guardar la pieza.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Esta sala no te reconoce." }, { status: 401 });
  const id = Number(new URL(request.url).searchParams.get("id"));
  const [row] = await db.select().from(tracks).where(eq(tracks.id, id)).limit(1);
  if (!row || row.source !== "Tu enlace") {
    return NextResponse.json({ error: "Solo puedes quitar piezas que tú agregaste." }, { status: 400 });
  }
  await db.delete(tracks).where(and(eq(tracks.id, id), eq(tracks.source, "Tu enlace")));
  return NextResponse.json({ ok: true });
}
