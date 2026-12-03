import { prisma } from "../database.js";
import { send, fail, clean, body } from "../middleware/http.js";
import {
  userFor,
  passwordHash,
  verify,
  setSession,
  hashToken,
  sessionToken,
} from "../middleware/auth.js";
export async function handleAuth(req, res, url) {
  const path = url.pathname,
    method = req.method;
  if (path === "/api/me" && method === "GET")
    return send(res, 200, { user: await userFor(req) });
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
    if (await prisma.user.findUnique({ where: { email } }))
      fail(409, "An account with this email already exists.");
    let user;
    try {
      user = await prisma.user.create({
        data: { name, email, password: passwordHash(password) },
        select: { id: true, name: true, email: true },
      });
    } catch (error) {
      if (error.code === "P2002")
        fail(409, "An account with this email already exists.");
      throw error;
    }
    await setSession(res, user.id);
    return send(res, 201, { user });
  }
  if (path === "/api/login" && method === "POST") {
    const b = await body(req),
      email = clean(b.email, 254).toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });
    if (
      !user ||
      typeof b.password !== "string" ||
      b.password.length > 128 ||
      !verify(b.password, user.password)
    )
      fail(401, "Incorrect email or password.");
    await setSession(res, user.id);
    return send(res, 200, {
      user: { id: user.id, name: user.name, email: user.email },
    });
  }
  if (path === "/api/logout" && method === "POST") {
    const token = sessionToken(req);
    if (token)
      await prisma.session.deleteMany({ where: { token: hashToken(token) } });
    res.setHeader(
      "Set-Cookie",
      "session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0",
    );
    return send(res, 200, { ok: true });
  }
  return send(res, 404, { error: "Not found." });
}
