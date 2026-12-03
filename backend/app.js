import http from "node:http";
import { readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { handleAuth } from "./routes/auth.js";
import { handleItems } from "./routes/items.js";
import { handleRequests } from "./routes/requests.js";
import { send } from "./middleware/http.js";
// Expose only known frontend assets, rather than arbitrary filesystem paths.
const assets = {
  "/": "index.html",
  "/js/app.js": "js/app.js",
  "/js/api.js": "js/api.js",
  "/js/ui.js": "js/ui.js",
  "/js/state.js": "js/state.js",
  "/js/items.js": "js/items.js",
  "/js/pages/auth.js": "js/pages/auth.js",
  "/js/pages/items.js": "js/pages/items.js",
  "/js/pages/dashboard.js": "js/pages/dashboard.js",
  "/js/pages/explore.js": "js/pages/explore.js",
  "/styles/main.css": "styles/main.css",
};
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
    const file = assets[url.pathname];
    if (!file) return send(res, 404, { error: "Not found." });
    const mime = {
      ".html": "text/html",
      ".js": "text/javascript",
      ".css": "text/css",
    }[extname(file)];
    res.writeHead(200, {
      "Content-Type": `${mime}; charset=utf-8`,
      "X-Content-Type-Options": "nosniff",
    });
    res.end(readFileSync(join("frontend", file)));
  } catch (error) {
    console.error(error.status ? error.message : error);
    if (!res.headersSent)
      send(res, error.status || 500, {
        error: error.status ? error.message : "Something went wrong.",
      });
    else res.end();
  }
});
