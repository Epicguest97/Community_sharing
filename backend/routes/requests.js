import { db, get, run, query, itemSelect, requestSelect } from "../database.js";
import { send, fail } from "../middleware/http.js";
import { requireUser } from "../middleware/auth.js";
export async function handleRequests(req, res, url) {
  const path = url.pathname,
    method = req.method;
  if (path === "/api/dashboard" && method === "GET") {
    const user = requireUser(req);
    return send(res, 200, {
      items: query(
        `${itemSelect} WHERE i.owner_id=? ORDER BY i.id DESC`,
        user.id,
      ),
      incoming: query(
        `${requestSelect} WHERE i.owner_id=? ORDER BY r.id DESC`,
        user.id,
      ),
      outgoing: query(
        `${requestSelect} WHERE r.borrower_id=? ORDER BY r.id DESC`,
        user.id,
      ),
    });
  }
  let match = path.match(
    /^\/api\/requests\/(\d+)\/(accept|decline|return|cancel)$/,
  );
  if (match && method === "POST") {
    const user = requireUser(req),
      id = Number(match[1]),
      action = match[2],
      r = get(`${requestSelect} WHERE r.id=?`, id);
    if (!r) fail(404, "Request not found.");
    if (
      action === "cancel" ? r.borrower_id !== user.id : r.owner_id !== user.id
    )
      fail(403, "You cannot perform this action.");
    const expected = action === "return" ? "accepted" : "pending",
      next = {
        accept: "accepted",
        decline: "declined",
        return: "returned",
        cancel: "cancelled",
      }[action];
    if (r.status !== expected) fail(409, "This request has already changed.");
    try {
      db.exec("BEGIN IMMEDIATE");
      if (
        action === "accept" &&
        !get("SELECT available FROM items WHERE id=?", r.item_id).available
      )
        fail(409, "This item is currently unavailable.");
      if (
        action === "accept" &&
        get(
          "SELECT id FROM requests WHERE item_id=? AND status='accepted'",
          r.item_id,
        )
      )
        fail(409, "This item is already on loan.");
      run("UPDATE requests SET status=? WHERE id=?", next, id);
      if (action === "accept")
        run(
          "UPDATE requests SET status='declined' WHERE item_id=? AND id<>? AND status='pending'",
          r.item_id,
          id,
        );
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
    return send(res, 200, { ok: true });
  }
  return send(res, 404, { error: "Not found." });
}
