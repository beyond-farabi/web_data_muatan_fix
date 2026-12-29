import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

// Cara kerja login di aplikasi ini (tanpa library auth, supaya terlihat jelas):
// 1. Saat masuk, server membuat token acak dan mengirimnya ke browser lewat cookie httpOnly.
// 2. Database hanya menyimpan HASH token itu (tabel Session), bukan tokennya.
// 3. Setiap request, server meng-hash cookie yang datang lalu mencarinya di tabel Session.

export const SESSION_COOKIE = "sid";
const SESSION_DAYS = 30;
const BCRYPT_ROUNDS = 12;

export type CurrentUser = { id: string; name: string; email: string };

export function hashPassword(password: string) {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

// Hash palsu untuk dibandingkan saat email tidak terdaftar, supaya waktu
// respons "email salah" dan "sandi salah" sama. Kalau tidak, penyerang bisa
// menebak email mana yang terdaftar hanya dari lamanya server menjawab.
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", BCRYPT_ROUNDS);

export async function verifyLogin(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  return user && valid ? user : null;
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await prisma.session.create({
    data: { id: hashToken(token), userId, expiresAt },
  });

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true, // JavaScript di browser tidak bisa membaca cookie ini
    sameSite: "lax", // tidak ikut terkirim dari form di situs lain
    secure: process.env.NODE_ENV === "production", // hanya lewat HTTPS saat produksi
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await prisma.session.deleteMany({ where: { id: hashToken(token) } });
  }
  store.delete(SESSION_COOKIE);
}

// `cache` memastikan satu request hanya menanyakan database sekali,
// walaupun getCurrentUser dipanggil dari beberapa komponen.
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { id: hashToken(token) },
    include: { user: { select: { id: true, name: true, email: true } } },
  });

  if (!session || session.expiresAt < new Date()) return null;
  return session.user;
});
