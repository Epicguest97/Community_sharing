import { PrismaClient } from '@prisma/client';

// DATABASE_URL is supplied by the deployment environment; credentials are never stored here.
export const prisma = new PrismaClient();

export async function initializeDatabase() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required. Configure a PostgreSQL connection before starting the server.');
  await prisma.$connect();
}

const itemInclude = {
  owner: { select: { name: true } },
  requests: { where: { status: 'accepted' }, select: { id: true } },
};
export async function findItem(id, client = prisma) {
  const item = await client.item.findUnique({ where: { id }, include: itemInclude });
  return item && presentItem(item);
}
export function presentItem({ owner, requests, ...item }) {
  return { ...item, owner_name: owner.name, borrowed: Number(requests.length > 0) };
}
export { itemInclude };
