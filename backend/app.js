import http from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { extname, join } from "node:path";
import { handleAuth } from "./routes/auth.js";
import { handleItems } from "./routes/items.js";
import { handleRequests } from "./routes/requests.js";
import { send } from "./middleware/http.js";
export const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname.startsWith("/api/")) {
      if (/^\/api\/(me|register|login|logout)$/.test(url.pathname))
        return await handleAuth(req, res, url);
      if (url.pathname.startsWith("/api/items"))
        return await handleItems(req, res, url);
      if (
        url.pathname === "/api/dashboard" ||
        url.pathname.startsWith("/api/requests/")
      )
        return await handleRequests(req, res, url);
      return send(res, 404, { error: "Not found." });
    }
    if (req.method !== "GET")
      return send(res, 405, { error: "Method not allowed." });
    const file =
      url.pathname === "/"
        ? "index.html"
        : /^\/assets\/[\w.-]+\.(js|css)$/.test(url.pathname)
          ? url.pathname.slice(1)
          : null;
    if (!file || !existsSync(join("frontend", "dist", file)))
      return send(res, 404, {
        error: "Frontend not built or file not found. Run npm run build.",
      });
    const mime = {
      ".html": "text/html",
      ".js": "text/javascript",
      ".css": "text/css",
    }[extname(file)];
    res.writeHead(200, {
      "Content-Type": `${mime}; charset=utf-8`,
      "X-Content-Type-Options": "nosniff",
    });
    res.end(readFileSync(join("frontend", "dist", file)));
  } catch (error) {
    console.error(error.status ? error.message : error);
    if (!res.headersSent)
      send(res, error.status || 500, {
        error: error.status ? error.message : "Something went wrong.",
      });
    else res.end();
  }
});
