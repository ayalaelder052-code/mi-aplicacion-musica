import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { searchArchive } from "@/lib/archive";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Esta sala no te reconoce." }, { status: 401 });
  const q = new URL(request.url).searchParams.get("q") || "";
  try {
    const tracks = await searchArchive(q);
    return NextResponse.json({ tracks });
  } catch {
    return NextResponse.json(
      { tracks: [], error: "El archivo libre no respondió. Tu sala local sigue disponible." },
      { status: 200 },
    );
  }
}
