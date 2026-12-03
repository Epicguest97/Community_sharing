# Commonplace

A community resource-sharing application built with React, a Node.js HTTP API, Prisma, and PostgreSQL. Members list items, search for resources, request loans, and manage requests through return.

## Structure

- `frontend/src/`: React screens, components, and API client.
- `backend/`: HTTP routing, authentication, and Prisma database access.
- `prisma/schema.prisma` and `prisma/migrations/`: PostgreSQL schema and migrations.
- `scripts/import-sqlite.js`: one-time import from a stopped application's SQLite backup.
- `test/`: PostgreSQL integration tests and an SQLite import test.

## Local development

Install Node.js 22.13 or newer and provision a local PostgreSQL database. Use a dedicated development database, then configure the connection:

```sh
npm ci
cp .env.example .env
# Edit .env with the development PostgreSQL URL. Do not commit credentials.
npm run db:migrate
npm start
```

`npm ci` generates Prisma Client; `db:migrate` applies the versioned schema; `npm start` builds and serves React with the API at http://localhost:3000. Prisma CLI reads `.env`; the Node start command also loads it. Existing environment variables take precedence over `.env`. For frontend hot reload run `npm run dev:frontend` in a second terminal; Vite proxies `/api` to port 3000.

## Deploy with EC2 and RDS PostgreSQL

The PostgreSQL version does not use `DATA_DIR` at runtime. Migrating this project to RDS is a deliberate cutover: the previous SQLite file is not used by PostgreSQL and is never removed by this project.

1. Create an RDS PostgreSQL database in the same region and VPC as EC2. Set **public access to No** and allow inbound TCP 5432 to the RDS security group only from the EC2 security group. Confirm outbound access from EC2 and verify costs before provisioning. Obtain the RDS endpoint and database name. Use the RDS endpoint hostname, not its changing IP address.
2. On EC2, install project dependencies with `npm ci`. Install the AWS RDS CA bundle from AWS documentation at a readable absolute path. Create `.env` with `umask 077; cp .env.example .env; chmod 600 .env` and edit `DATABASE_URL` with the dedicated database username, URL-encoded password, RDS endpoint, port, and database name. Use `sslmode=verify-full` and the CA bundle path as shown in `.env.example`. Never commit this file or paste its contents into chat. Grant the migration user permission to create and modify its application schema; use a separate least-privilege runtime user where practical.
3. **Back up the existing SQLite data and stop application writes before import.** Identify the correct PM2 application with `pm2 list`, then stop that application only. On EC2, create a consistent SQLite backup using `sqlite3 /home/ubuntu/Community_sharing/data/commonplace.sqlite ".backup '/home/ubuntu/commonplace-backup.sqlite'"` (install the `sqlite3` CLI first if needed). Keep the backup outside the repository, restrict its permissions, and verify it with `sqlite3 /home/ubuntu/commonplace-backup.sqlite 'PRAGMA integrity_check;'`. Stopping writes prevents changes from being missed during the copy.
4. Apply the PostgreSQL schema using `npm run db:migrate`. For existing data, run `npm run db:import-sqlite -- /home/ubuntu/commonplace-backup.sqlite`. The import uses one transaction, preserves IDs, password hashes and sessions, advances ID sequences, and refuses a target with any existing application rows. A failed import is rolled back; retain the backup. If starting fresh, omit the import. Do not run the old SQLite-backed app or accept writes during the migration.
5. Build with `npm run build`. Start the PostgreSQL backend with the `.env` loaded. For PM2 running the Node entry point directly, configure its Node arguments to include `--env-file=/home/ubuntu/Community_sharing/.env`; ensure it runs with working directory `/home/ubuntu/Community_sharing`. If PM2 runs `npm start`, the package start script loads `.env` itself. Ensure only one PM2 process owns port 3000. Set `COOKIE_SECURE=true` in the PM2 environment once serving through HTTPS. Save the PM2 process list, check logs, and test `/api/me`, login, listing creation, requests, approval and return before directing traffic to it.
6. Back up the RDS database and rehearse restore. Retain the original SQLite backup until the migration is verified. If verification fails, stop the new backend and restore the previous application version and its SQLite database rather than attempting to merge divergent writes.

The app enforces a single active loan and a single pending request per borrower with PostgreSQL partial unique indexes, plus row locks when changing availability or making request decisions. Scheduled loan dates are informational: an accepted loan remains unavailable until returned.

The Vercel configuration publishes `frontend/dist` and proxies `/api` to `https://demand-backend.mehul.sbs`. Vercel does not deploy the backend or database.

## Tests

Use a disposable **local** PostgreSQL database, not production. Set `TEST_DATABASE_URL` to its connection URL and run `npm test`. Each test file applies migrations in a random isolated schema and drops that schema afterwards. Tests exercise the borrowing workflow, concurrent approvals, and import from an older SQLite schema. Example:

```sh
TEST_DATABASE_URL='postgresql://postgres:password@localhost:5432/commonplace_test' npm test
```

This prototype does not verify community membership, provide password recovery, send notifications, or include production-grade rate limiting.

### Seed a fresh database

After `npm run db:migrate`, set `SEED_OWNER_EMAIL`, `SEED_OWNER_NAME`, and a unique `SEED_OWNER_PASSWORD` (at least eight characters) in the private `.env` file, then run `npm run db:seed`. This creates an owner who can log in and four clearly labeled sample items. It never clears existing data, verifies the password if the owner already exists, and can be rerun without adding duplicate samples. Remove the seed password from `.env` after seeding. The sample owner can sign in to accept and return requests; register a second account to try borrowing.
