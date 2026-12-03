# Commonplace

A community resource-sharing application. Members can list items, discover resources, request a loan, and manage requests through return. Data is stored in SQLite on disk.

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
