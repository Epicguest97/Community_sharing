import { prisma, findItem, itemInclude, presentItem } from "../database.js";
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
    const items = await prisma.item.findMany({
      where: {
        ...(category ? { category } : {}),
        OR: [
          { title: { contains: search, mode: "insensitive" } },
          { description: { contains: search, mode: "insensitive" } },
        ],
      },
      include: itemInclude,
      orderBy: { id: "desc" },
    });
    return send(res, 200, { items: items.map(presentItem) });
  }
  if (path === "/api/items" && method === "POST") {
    const user = await requireUser(req),
      b = await body(req),
      title = clean(b.title, 100),
      description = clean(b.description, 1000),
      location = clean(b.location, 100),
      category = clean(b.category, 30),
      condition = clean(b.condition, 30),
      image_url = clean(b.image_url, 2048),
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
    if (image_url) {
      try {
        if (!["http:", "https:"].includes(new URL(image_url).protocol))
          throw Error();
      } catch {
        fail(400, "Enter a valid HTTP or HTTPS image URL.");
      }
    }
    const item = await prisma.item.create({
      data: {
        owner_id: user.id,
        title,
        description,
        location,
        category,
        condition,
        image_url,
        available: Number(available),
      },
      include: itemInclude,
    });
    return send(res, 201, { item: presentItem(item) });
  }
  let match = path.match(/^\/api\/items\/(\d+)$/);
  if (match && method === "GET") {
    const item = await findItem(Number(match[1]));
    if (!item) fail(404, "Item not found.");
    return send(res, 200, { item });
  }
  match = path.match(/^\/api\/items\/(\d+)\/availability$/);
  if (match && method === "POST") {
    const user = await requireUser(req);
    const b = await body(req);
    if (typeof b.available !== "boolean")
      fail(400, "Choose a valid availability.");
    const item = await prisma.$transaction(async tx => {
      const id = Number(match[1]);
      await tx.$queryRaw`SELECT id FROM items WHERE id = ${id} FOR UPDATE`;
      const current = await findItem(id, tx);
      if (!current) fail(404, "Item not found.");
      if (current.owner_id !== user.id) fail(403, "Only the owner can change availability.");
      await tx.item.update({ where: { id }, data: { available: Number(b.available) } });
      return findItem(id, tx);
    });
    return send(res, 200, { item });
  }
  match = path.match(/^\/api\/items\/(\d+)\/requests$/);
  if (match && method === "POST") {
    const user = await requireUser(req),
      b = await body(req),
      message = clean(b.message, 500),
      start = b.start_date,
      end = b.end_date,
      today = new Date().toISOString().slice(0, 10);
    if (!validDate(start) || !validDate(end) || start < today || end < start)
      fail(
        400,
        "Choose valid dates starting today or later, with the return date after the start date.",
      );
    try {
      await prisma.$transaction(async (tx) => {
        const id = Number(match[1]);
        await tx.$queryRaw`SELECT id FROM items WHERE id = ${id} FOR UPDATE`;
        const item = await findItem(id, tx);
        if (!item) fail(404, "Item not found.");
        if (item.owner_id === user.id)
          fail(400, "You cannot request your own item.");
        if (!item.available || item.borrowed)
          fail(409, "This item is currently unavailable.");
        if (
          await tx.request.findFirst({
            where: {
              item_id: item.id,
              borrower_id: user.id,
              status: "pending",
            },
          })
        )
          fail(409, "You already have a pending request for this item.");
        await tx.request.create({
          data: {
            item_id: item.id,
            borrower_id: user.id,
            start_date: start,
            end_date: end,
            message,
          },
        });
      });
    } catch (error) {
      if (error.code === "P2002")
        fail(409, "You already have a pending request for this item.");
      throw error;
    }
    return send(res, 201, { ok: true });
  }
  return send(res, 404, { error: "Not found." });
}
