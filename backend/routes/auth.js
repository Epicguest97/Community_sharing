import { get, run } from "../database.js";
import { send, fail, clean, body } from "../middleware/http.js";
import {
  userFor,
  passwordHash,
  verify,
  setSession,
  hashToken,
} from "../middleware/auth.js";
export async function handleAuth(req, res, url) {
  const path = url.pathname,
    method = req.method;
  if (path === "/api/me" && method === "GET")
    return send(res, 200, { user: userFor(req) });
  if (path === "/api/register" && method === "POST") {
    const b = await body(req),
      name = clean(b.name, 80),
      email = clean(b.email, 254).toLowerCase(),
      password = b.password;
    if (
      name.length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 128
    )
      fail(400, "Enter a name, valid email, and password of 8–128 characters.");
    if (get("SELECT id FROM users WHERE email=?", email))
      fail(409, "An account with this email already exists.");
    const id = Number(
      run(
        "INSERT INTO users (name,email,password) VALUES (?,?,?)",
        name,
        email,
        passwordHash(password),
      ).lastInsertRowid,
    );
    setSession(res, id);
    return send(res, 201, { user: { id, name, email } });
  }
  if (path === "/api/login" && method === "POST") {
    const b = await body(req),
      email = clean(b.email, 254).toLowerCase();
    const u = get("SELECT * FROM users WHERE email=?", email);
    if (
      !u ||
      typeof b.password !== "string" ||
      b.password.length > 128 ||
      !verify(b.password, u.password)
    )
      fail(401, "Incorrect email or password.");
    setSession(res, u.id);
    return send(res, 200, { user: { id: u.id, name: u.name, email: u.email } });
  }
  if (path === "/api/logout" && method === "POST") {
    const token = (req.headers.cookie || "")
      .split(";")
      .map((x) => x.trim())
      .find((x) => x.startsWith("session="))
      ?.slice(8);
    if (token) run("DELETE FROM sessions WHERE token=?", hashToken(token));
    res.setHeader(
      "Set-Cookie",
      "session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0",
    );
    return send(res, 200, { ok: true });
  }
  return send(res, 404, { error: "Not found." });
}
