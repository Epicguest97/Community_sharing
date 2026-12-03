import { get, run, query, itemSelect } from "../database.js";
import { send, fail, clean, body } from "../middleware/http.js";
import { requireUser } from "../middleware/auth.js";
const categories = [
  "Books",
  "Tools",
  "Sports",
  "Electronics",
  "Kitchen",
  "Other",
];
const conditions = ["Like new", "Good", "Well used"];
function validDate(s) {
  return (
    typeof s === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(s) &&
    !Number.isNaN(Date.parse(s)) &&
    new Date(s).toISOString().slice(0, 10) === s
  );
}
export async function handleItems(req, res, url) {
  const path = url.pathname,
    method = req.method;
  if (path === "/api/items" && method === "GET") {
    const search = clean(url.searchParams.get("q"), 100),
      category = clean(url.searchParams.get("category"), 30);
    return send(res, 200, {
      items: query(
        `${itemSelect} WHERE (i.title LIKE ? OR i.description LIKE ?) AND (?='' OR i.category=?) ORDER BY i.created_at DESC,i.id DESC`,
        `%${search}%`,
        `%${search}%`,
        category,
        category,
      ),
    });
  }
  if (path === "/api/items" && method === "POST") {
    const user = requireUser(req),
      b = await body(req),
      title = clean(b.title, 100),
      description = clean(b.description, 1000),
      location = clean(b.location, 100),
      category = clean(b.category, 30),
      condition = clean(b.condition, 30),
      imageUrl = clean(b.image_url, 2048),
      available = b.available === undefined ? true : b.available;
    if (
      title.length < 3 ||
      description.length < 10 ||
      !location ||
      !categories.includes(category) ||
      !conditions.includes(condition) ||
      typeof available !== "boolean"
    )
      fail(
        400,
        "Please complete all fields with a descriptive title and description.",
      );
    if (imageUrl) {
      try {
        const parsed = new URL(imageUrl);
        if (!["http:", "https:"].includes(parsed.protocol)) throw Error();
      } catch {
        fail(400, "Enter a valid HTTP or HTTPS image URL.");
      }
    }
    const id = Number(
      run(
        "INSERT INTO items(owner_id,title,category,description,condition,location,image_url,available) VALUES(?,?,?,?,?,?,?,?)",
        user.id,
        title,
        category,
        description,
        condition,
        location,
        imageUrl,
        Number(available),
      ).lastInsertRowid,
    );
    return send(res, 201, { item: get(`${itemSelect} WHERE i.id=?`, id) });
  }
  let match = path.match(/^\/api\/items\/(\d+)$/);
  if (match && method === "GET") {
    const item = get(`${itemSelect} WHERE i.id=?`, Number(match[1]));
    if (!item) fail(404, "Item not found.");
    return send(res, 200, { item });
  }
  match = path.match(/^\/api\/items\/(\d+)\/availability$/);
  if (match && method === "POST") {
    const user = requireUser(req),
      item = get(`${itemSelect} WHERE i.id=?`, Number(match[1]));
    if (!item) fail(404, "Item not found.");
    if (item.owner_id !== user.id)
      fail(403, "Only the owner can change availability.");
    const b = await body(req);
    if (typeof b.available !== "boolean")
      fail(400, "Choose a valid availability.");
    run(
      "UPDATE items SET available=? WHERE id=?",
      Number(b.available),
      item.id,
    );
    return send(res, 200, { item: get(`${itemSelect} WHERE i.id=?`, item.id) });
  }
  match = path.match(/^\/api\/items\/(\d+)\/requests$/);
  if (match && method === "POST") {
    const user = requireUser(req),
      item = get(`${itemSelect} WHERE i.id=?`, Number(match[1]));
    if (!item) fail(404, "Item not found.");
    if (item.owner_id === user.id)
      fail(400, "You cannot request your own item.");
    if (!item.available || item.borrowed)
      fail(409, "This item is currently unavailable.");
    const b = await body(req),
      message = clean(b.message, 500),
      start = b.start_date,
      end = b.end_date,
      today = new Date().toISOString().slice(0, 10);
    if (!validDate(start) || !validDate(end) || start < today || end < start)
      fail(
        400,
        "Choose valid dates starting today or later, with the return date after the start date.",
      );
    if (
      get(
        "SELECT id FROM requests WHERE item_id=? AND borrower_id=? AND status='pending'",
        item.id,
        user.id,
      )
    )
      fail(409, "You already have a pending request for this item.");
    run(
      "INSERT INTO requests(item_id,borrower_id,start_date,end_date,message) VALUES(?,?,?,?,?)",
      item.id,
      user.id,
      start,
      end,
      message,
    );
    return send(res, 201, { ok: true });
  }
  return send(res, 404, { error: "Not found." });
}
