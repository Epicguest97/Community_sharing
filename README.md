# Commonplace

A community resource-sharing application. Members list items, search the community shelf, request a loan, and manage requests through return.

## Stack and architecture

- **Frontend:** React components built with Vite. The frontend calls the backend's `/api` endpoints.
- **Backend:** Node.js HTTP server with separate route handlers and authentication helpers.
- **Storage:** SQLite, accessed by Prisma Client. The Prisma data model is in `prisma/schema.prisma`.

```text
frontend/src/
  main.jsx                 Application shell, navigation and session state
  api.js                   HTTP requests to the backend
  components/Items.jsx     Reusable item cards and images
  pages/                   Explore, authentication, listing, detail and dashboard screens
frontend/styles/           Responsive CSS
backend/
  server.js                Database initialization and server startup
  app.js                   HTTP routing and serving the built React app
  database.js              Prisma client, schema bootstrap and item queries
  middleware/              Authentication and HTTP helpers
  routes/                  Authentication, items and borrowing endpoints
prisma/schema.prisma       Prisma models mapped to the SQLite tables
test/                      API workflow tests
```

## Run locally

Use Node.js 22.13 or newer (Node 24 LTS is recommended). Install dependencies and start the application:

```sh
npm install
npm start
```

`npm install` generates the Prisma client. `npm start` builds the React frontend and serves it with the backend at http://localhost:3000. To develop the frontend with hot reload, run `npm start` in one terminal and `npm run dev:frontend` in another; Vite proxies API requests to port 3000.

Create two accounts to demonstrate the full workflow: list an item with one account, request it with the other, then sign back in as the owner to accept and mark it returned. Pending requests for the same item are declined when one is accepted. Dates are indicative; an accepted item remains unavailable until marked returned.

Listings can include an optional HTTP or HTTPS image URL; a category icon is shown if the image is missing or fails to load. Owners can set availability when listing an item and change it from the item detail page. Unavailable items cannot receive requests or have pending requests accepted. Pending requests remain pending while availability is paused. An active loan also blocks requests until returned, independently of the owner's setting.

The server initializes the SQLite tables and partial indexes on startup. It preserves existing application data and upgrades older databases, including the session expiry column needed by Prisma. The schema bootstrap is specific to this prototype; it is not a Prisma Migrate history. Back up the database before a deployment or upgrade.

## Configuration

- `PORT`: HTTP port, default `3000`.
- `DATA_DIR`: directory for the SQLite database, default `./data`. Keep this directory on persistent storage and back it up.
- `COOKIE_SECURE=true`: set when serving over HTTPS; session cookies will only be sent securely.

For a later EC2 deployment, build with development dependencies installed, run Node as a managed service behind an HTTPS reverse proxy, set `COOKIE_SECURE=true`, and use a persistent data directory. This is a single-community prototype: it does not verify community membership, send notifications, provide password recovery, or include production-grade rate limiting. Users coordinate handoff outside the app.

The Vercel configuration publishes the React build from `frontend/dist` only. It does not deploy the Node server or SQLite database: authentication, listings, and borrowing require a separately hosted API routed under `/api`. For the complete application, run the Node server and a persistent SQLite volume together, such as on EC2.

## Tests

Run `npm test` for the API workflow tests. Tests use a temporary database and a separate local port.
