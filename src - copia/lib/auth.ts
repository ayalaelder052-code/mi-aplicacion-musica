import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { ensureSeed } from "@/lib/seed";
import { readSessionToken } from "@/lib/session";

export const SESSION_COOKIE = "sola_session";

export async function getSession() {
  const jar = await cookies();
  return readSessionToken(jar.get(SESSION_COOKIE)?.value);
}

export async function requireUser() {
  await ensureSeed();
  const session = await getSession();
  if (!session) redirect("/login");
  const [user] = await db.select().from(users).where(eq(users.id, session.uid)).limit(1);
  if (!user) redirect("/login");
  return user;
}

export async function currentUser() {
  await ensureSeed();
  const session = await getSession();
  if (!session) return null;
  const [user] = await db.select().from(users).where(eq(users.id, session.uid)).limit(1);
  return user ?? null;
}
