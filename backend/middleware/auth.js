import {
  scryptSync,
  randomBytes,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { prisma } from "../database.js";
import { fail } from "./http.js";
export const hashToken = (token) =>
  createHash("sha256").update(token).digest("hex");
export function passwordHash(password) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}
export function verify(password, stored) {
  const [salt, hash] = stored.split(":");
  const expected = Buffer.from(hash, "hex");
  const actual = scryptSync(password, salt, 64);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
export function sessionToken(req) {
  return (req.headers.cookie || "")
    .split(";")
    .map((x) => x.trim())
    .find((x) => x.startsWith("session="))
    ?.slice(8);
}
export async function userFor(req) {
  const token = sessionToken(req);
  if (!token) return null;
  const session = await prisma.session.findUnique({
    where: { token: hashToken(token) },
    include: { user: { select: { id: true, name: true, email: true } } },
  });
  return session && session.expires_at > BigInt(Date.now())
    ? session.user
    : null;
}
export async function requireUser(req) {
  const user = await userFor(req);
  if (!user) fail(401, "Please sign in to continue.");
  return user;
}
export async function setSession(res, id) {
  const token = randomBytes(32).toString("hex");
  await prisma.session.create({
    data: {
      token: hashToken(token),
      user_id: id,
      expires_at: BigInt(Date.now() + 7 * 86400000),
    },
  });
  res.setHeader(
    "Set-Cookie",
    `session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800${process.env.COOKIE_SECURE === "true" ? "; Secure" : ""}`,
  );
}
