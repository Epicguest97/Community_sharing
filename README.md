# Commonplace

A community resource-sharing application. Members can list items, discover resources, request a loan, and manage requests through return. Data is stored in SQLite on disk.

## Project structure

```text
frontend/
  index.html              HTML shell
  styles/main.css         Visual design and responsive layout
  js/app.js               Browser startup, navigation and account header
  js/api.js               HTTP requests to the backend
  js/state.js             Shared user and dashboard state
  js/ui.js, js/items.js   Shared UI helpers and item cards
  js/pages/               Explore, authentication, item and dashboard screens
backend/
  server.js               Starts the HTTP server
  app.js                  Dispatches requests and serves frontend assets
  database.js             SQLite connection, schema and queries
  middleware/http.js      JSON responses, input parsing and errors
  middleware/auth.js      Password hashing, sessions and authentication checks
  routes/auth.js          Registration, login and logout endpoints
  routes/items.js         Listings, availability and borrowing requests
  routes/requests.js      Dashboard and request decisions
test/                     End-to-end API workflow tests
```

The browser calls the backend's `/api` endpoints. The backend validates each action and reads or writes SQLite; it also serves the frontend assets, so both run on the same port. Authentication and HTTP helpers are explicitly called by route handlers; this project uses Node's built-in HTTP server rather than an Express middleware pipeline.

## Run locally

Install Node.js 22.13 or newer (Node 24 LTS is recommended). No npm dependencies or separate database are required.

```sh
npm start
```

Open http://localhost:3000. Create two accounts to demonstrate the full workflow: list an item with one account, request it with the other, then sign back in as the owner to accept and mark it returned. Pending requests for the same item are declined when one is accepted. Dates are indicative; an accepted item remains unavailable until marked returned.

Listings can include an optional HTTP or HTTPS image URL; a category icon is shown if the image is missing or fails to load. Owners can set availability when listing an item and change it from the item detail page. Unavailable items cannot receive requests or have pending requests accepted. Pending requests remain pending while availability is paused. An active loan also blocks requests until returned, independently of the owner's setting. Existing databases are upgraded automatically on startup.

## Configuration

- `PORT`: HTTP port, default `3000`.
- `DATA_DIR`: directory for the SQLite database, default `./data`. Keep this directory on persistent storage and back it up.
- `COOKIE_SECURE=true`: set when serving over HTTPS; session cookies will only be sent securely.

For a later EC2 deployment, run Node as a managed service, place the app behind an HTTPS reverse proxy, set `COOKIE_SECURE=true`, and use a persistent data directory. This is a single-community prototype: it does not verify community membership, send notifications, provide password recovery, or include production-grade rate limiting. Users coordinate handoff outside the app.

## Tests

Run `npm test` for the API workflow tests. Tests use a temporary database and a separate local port.
