import {
  scryptSync,
  randomBytes,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { get, run } from "../database.js";
import { fail } from "./http.js";
export const hashToken = (t) => createHash("sha256").update(t).digest("hex");
export function passwordHash(password) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}
export function verify(password, stored) {
  const [salt, hash] = stored.split(":");
  const actual = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
export function userFor(req) {
  const token = (req.headers.cookie || "")
    .split(";")
    .map((x) => x.trim())
    .find((x) => x.startsWith("session="))
    ?.slice(8);
  if (!token) return null;
  return get(
    "SELECT u.id,u.name,u.email FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.token=? AND s.expires_at>?",
    hashToken(token),
    Date.now(),
  );
}
export function requireUser(req) {
  const user = userFor(req);
  if (!user) fail(401, "Please sign in to continue.");
  return user;
}
export function setSession(res, id) {
  const token = randomBytes(32).toString("hex");
  run(
    "INSERT INTO sessions VALUES (?,?,?)",
    hashToken(token),
    id,
    Date.now() + 7 * 86400000,
  );
  res.setHeader(
    "Set-Cookie",
    `session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800${process.env.COOKIE_SECURE === "true" ? "; Secure" : ""}`,
  );
}
