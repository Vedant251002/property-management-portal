// Small, dependency-light session: a signed cookie holding the user id.
// Passwords are hashed with bcrypt.
import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { prisma } from "./db";

const COOKIE = "pm_session";

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error("SESSION_SECRET is not set");
  return s;
}

function sign(value: string): string {
  return createHmac("sha256", secret()).update(value).digest("hex");
}

export async function signIn(email: string, password: string): Promise<boolean> {
  const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) return false;
  const value = `${user.id}.${Date.now()}`;
  cookies().set(COOKIE, `${value}.${sign(value)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 14,
    path: "/",
  });
  return true;
}

export function signOut() {
  cookies().delete(COOKIE);
}

export async function currentUser() {
  const raw = cookies().get(COOKIE)?.value;
  if (!raw) return null;
  const [id, issued, mac] = raw.split(".");
  const expected = sign(`${id}.${issued}`);
  if (!mac || mac.length !== expected.length || !timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) return null;
  return prisma.user.findUnique({ where: { id: Number(id) }, include: { tenant: true } });
}

export async function requireManager() {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (user.role !== "manager") redirect("/portal");
  return user;
}

export async function requireTenant() {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (user.role !== "tenant" || !user.tenantId) redirect("/");
  return user as typeof user & { tenantId: number };
}
