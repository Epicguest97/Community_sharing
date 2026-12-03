import { prisma } from '../backend/database.js';
import { passwordHash, verify } from '../backend/middleware/auth.js';

// The owner can sign in and approve requests; no shared or hard-coded password is used.
const email = process.env.SEED_OWNER_EMAIL?.trim().toLowerCase();
const password = process.env.SEED_OWNER_PASSWORD;
const name = process.env.SEED_OWNER_NAME?.trim() || 'Community Shelf';
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password || password.length < 8 || password.length > 128 || name.length > 80 || name.length < 2) {
  console.error('Set SEED_OWNER_EMAIL, SEED_OWNER_NAME, and SEED_OWNER_PASSWORD (8–128 characters) in your private environment before seeding.');
  process.exit(1);
}
const samples = [
  { title: 'Cordless drill', category: 'Tools', condition: 'Good', location: 'Community center', description: 'Sample listing: a cordless drill for small home projects. Please return it charged.' },
  { title: 'Scientific calculator', category: 'Electronics', condition: 'Good', location: 'Library', description: 'Sample listing: a scientific calculator available for classes and exams.' },
  { title: 'Badminton racket set', category: 'Sports', condition: 'Well used', location: 'Sports hall', description: 'Sample listing: two badminton rackets, ready for a friendly game.' },
  { title: 'Beginner gardening book', category: 'Books', condition: 'Good', location: 'Community center', description: 'Sample listing: a practical introduction to growing plants and herbs.' },
];
try {
  const result = await prisma.$transaction(async tx => {
    // Serialize seed runs to prevent duplicate sample listings.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(718592133)`;
    let owner = await tx.user.findUnique({ where: { email } });
    if (owner && !verify(password, owner.password)) throw new Error('An account with this email exists; its password does not match. No data was changed.');
    if (!owner) owner = await tx.user.create({ data: { email, name, password: passwordHash(password) } });
    let added = 0;
    for (const item of samples) {
      if (!(await tx.item.findFirst({ where: { owner_id: owner.id, title: item.title, description: item.description } }))) {
        await tx.item.create({ data: { ...item, owner_id: owner.id } });
        added++;
      }
    }
    return added;
  });
  console.log(`Sample listings added: ${result}. Existing accounts and listings were preserved.`);
} catch (error) {
  console.error('Seeding failed:', error.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
