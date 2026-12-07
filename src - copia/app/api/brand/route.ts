import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { ensureSeed } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  await ensureSeed();
  const [user] = await db.select({ logoMime: users.logoMime, logoData: users.logoData }).from(users).limit(1);
  if (!user?.logoData || !user.logoMime) {
    return NextResponse.redirect(new URL("/brand/logo.jpg", request.url));
  }
  const bytes = Buffer.from(user.logoData, "base64");
  return new NextResponse(new Uint8Array(bytes), {
    headers: {
      "content-type": user.logoMime,
      "cache-control": "private, max-age=30",
    },
  });
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Esta sala no te reconoce." }, { status: 401 });
  const form = await request.formData();
  const file = form.get("logo");
  if (!(file instanceof File)) return NextResponse.json({ error: "Falta el archivo del sello." }, { status: 400 });
  if (!file.type.startsWith("image/")) return NextResponse.json({ error: "El sello tiene que ser una imagen." }, { status: 400 });
  if (file.size > 1_200_000) return NextResponse.json({ error: "El sello pesa demasiado. Usa una imagen de menos de 1.2 MB." }, { status: 400 });
  const data = Buffer.from(await file.arrayBuffer()).toString("base64");
  await db.update(users).set({ logoMime: file.type, logoData: data }).where(eq(users.id, user.id));
  return NextResponse.json({ ok: true, version: Date.now() });
}
