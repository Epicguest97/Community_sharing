import { prisma, itemInclude, presentItem } from "../database.js";
import { send, fail } from "../middleware/http.js";
import { requireUser } from "../middleware/auth.js";
const requestInclude = {
  item: { include: { owner: { select: { name: true } } } },
  borrower: { select: { name: true } },
};
function presentRequest({ item, borrower, ...request }) {
  return {
    ...request,
    item_title: item.title,
    category: item.category,
    owner_id: item.owner_id,
    borrower_name: borrower.name,
    owner_name: item.owner.name,
  };
}
export async function handleRequests(req, res, url) {
  const path = url.pathname,
    method = req.method;
  if (path === "/api/dashboard" && method === "GET") {
    const user = await requireUser(req);
    const [items, incoming, outgoing] = await Promise.all([
      prisma.item.findMany({
        where: { owner_id: user.id },
        include: itemInclude,
        orderBy: { id: "desc" },
      }),
      prisma.request.findMany({
        where: { item: { owner_id: user.id } },
        include: requestInclude,
        orderBy: { id: "desc" },
      }),
      prisma.request.findMany({
        where: { borrower_id: user.id },
        include: requestInclude,
        orderBy: { id: "desc" },
      }),
    ]);
    return send(res, 200, {
      items: items.map(presentItem),
      incoming: incoming.map(presentRequest),
      outgoing: outgoing.map(presentRequest),
    });
  }
  const match = path.match(
    /^\/api\/requests\/(\d+)\/(accept|decline|return|cancel)$/,
  );
  if (match && method === "POST") {
    const user = await requireUser(req),
      id = Number(match[1]),
      action = match[2];
    try {
      await prisma.$transaction(async (tx) => {
        let r = await tx.request.findUnique({
          where: { id },
          include: { item: true },
        });
        if (!r) fail(404, "Request not found.");
        await tx.$queryRaw`SELECT id FROM items WHERE id = ${r.item_id} FOR UPDATE`;
        r = await tx.request.findUnique({ where: { id }, include: { item: true } });
        if (
          action === "cancel"
            ? r.borrower_id !== user.id
            : r.item.owner_id !== user.id
        )
          fail(403, "You cannot perform this action.");
        const expected = action === "return" ? "accepted" : "pending",
          next = {
            accept: "accepted",
            decline: "declined",
            return: "returned",
            cancel: "cancelled",
          }[action];
        if (r.status !== expected)
          fail(409, "This request has already changed.");
        if (action === "accept" && !r.item.available)
          fail(409, "This item is currently unavailable.");
        if (
          action === "accept" &&
          (await tx.request.findFirst({
            where: { item_id: r.item_id, status: "accepted" },
          }))
        )
          fail(409, "This item is already on loan.");
        await tx.request.update({ where: { id }, data: { status: next } });
        if (action === "accept")
          await tx.request.updateMany({
            where: { item_id: r.item_id, id: { not: id }, status: "pending" },
            data: { status: "declined" },
          });
      });
    } catch (error) {
      if (error.code === "P2002") fail(409, "This item is already on loan.");
      throw error;
    }
    return send(res, 200, { ok: true });
  }
  return send(res, 404, { error: "Not found." });
}
