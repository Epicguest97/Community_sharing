import { test, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createTestDatabase } from "./database-fixture.js";
const database = createTestDatabase();
const port = 18000 + Math.floor(Math.random() * 10000);
const server = spawn(process.execPath, ["backend/server.js"], {
  env: { ...process.env, PORT: String(port), DATABASE_URL: database.url },
  stdio: ["ignore", "pipe", "inherit"],
});
after(async () => {
  if (server.exitCode === null) {
    server.kill();
    await new Promise(resolve => server.once("exit", resolve));
  }
  await database.cleanup();
});
const ready = new Promise((resolve, reject) => {
  server.stdout.on("data", resolve);
  server.on("error", reject);
  server.on("exit", code => reject(Error("Server exited " + code)));
});
async function req(path, method = "GET", data, cookie) {
  const r = await fetch(`http://localhost:${port}/api${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(cookie ? { Cookie: cookie } : {}),
    },
    ...(data ? { body: JSON.stringify(data) } : {}),
  });
  return {
    status: r.status,
    body: await r.json(),
    cookie: r.headers.get("set-cookie")?.split(";")[0],
  };
}
test("complete loan flow enforces ownership and availability", async () => {
  await ready;
  const a = await req("/register", "POST", {
      name: "Owner",
      email: "owner@example.com",
      password: "password1",
    }),
    b = await req("/register", "POST", {
      name: "Borrower",
      email: "borrower@example.com",
      password: "password2",
    }),
    c = await req("/register", "POST", {
      name: "Other",
      email: "other@example.com",
      password: "password3",
    });
  assert.equal(a.status, 201);
  assert.equal(b.status, 201);
  const item = await req(
    "/items",
    "POST",
    {
      title: "Cordless drill",
      category: "Tools",
      condition: "Good",
      description: "A useful drill for small jobs.",
      location: "North block",
    },
    a.cookie,
  );
  assert.equal(item.status, 201);
  const id = item.body.item.id;
  const date = { start_date: "2099-01-01", end_date: "2099-01-02" };
  assert.equal(
    (await req(`/items/${id}/requests`, "POST", date, a.cookie)).status,
    400,
  );
  assert.equal(
    (await req(`/items/${id}/requests`, "POST", date, b.cookie)).status,
    201,
  );
  assert.equal(
    (await req(`/items/${id}/requests`, "POST", date, b.cookie)).status,
    409,
  );
  assert.equal(
    (await req(`/items/${id}/requests`, "POST", date, c.cookie)).status,
    201,
  );
  const dash = await req("/dashboard", "GET", null, a.cookie);
  const loan = dash.body.incoming.find((x) => x.borrower_name === "Borrower");
  assert.equal(
    (await req(`/requests/${loan.id}/accept`, "POST", {}, b.cookie)).status,
    403,
  );
  assert.equal(
    (await req(`/requests/${loan.id}/accept`, "POST", {}, a.cookie)).status,
    200,
  );
  assert.equal((await req(`/items/${id}`)).body.item.borrowed, 1);
  assert.equal(
    (await req("/dashboard", "GET", null, c.cookie)).body.outgoing[0].status,
    "declined",
  );
  assert.equal(
    (await req(`/items/${id}/requests`, "POST", date, c.cookie)).status,
    409,
  );
  assert.equal(
    (await req(`/requests/${loan.id}/return`, "POST", {}, a.cookie)).status,
    200,
  );
  assert.equal((await req(`/items/${id}`)).body.item.borrowed, 0);
  assert.equal(
    (await req(`/items/${id}/requests`, "POST", date, c.cookie)).status,
    201,
  );
});
test("image URLs and owner availability control requests and approvals", async () => {
  await ready;
  const owner = await req("/register", "POST", {
      name: "Another owner",
      email: "owner2@example.com",
      password: "password1",
    }),
    borrower = await req("/register", "POST", {
      name: "Another borrower",
      email: "borrower2@example.com",
      password: "password2",
    });
  const details = {
    title: "A book",
    category: "Books",
    condition: "Good",
    description: "A book worth sharing.",
    location: "Library",
    image_url: "https://example.com/book.jpg",
    available: false,
  };
  assert.equal(
    (
      await req(
        "/items",
        "POST",
        { ...details, image_url: "javascript:alert(1)" },
        owner.cookie,
      )
    ).status,
    400,
  );
  const created = await req("/items", "POST", details, owner.cookie);
  assert.equal(created.status, 201);
  const id = created.body.item.id;
  assert.equal(created.body.item.image_url, details.image_url);
  assert.equal(created.body.item.available, 0);
  const dates = { start_date: "2099-01-01", end_date: "2099-01-02" };
  assert.equal(
    (await req(`/items/${id}/requests`, "POST", dates, borrower.cookie)).status,
    409,
  );
  assert.equal(
    (
      await req(
        `/items/${id}/availability`,
        "POST",
        { available: true },
        borrower.cookie,
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await req(
        `/items/${id}/availability`,
        "POST",
        { available: true },
        owner.cookie,
      )
    ).status,
    200,
  );
  assert.equal(
    (await req(`/items/${id}/requests`, "POST", dates, borrower.cookie)).status,
    201,
  );
  const pending = (await req("/dashboard", "GET", null, owner.cookie)).body
    .incoming[0];
  await req(
    `/items/${id}/availability`,
    "POST",
    { available: false },
    owner.cookie,
  );
  assert.equal(
    (await req(`/requests/${pending.id}/accept`, "POST", {}, owner.cookie))
      .status,
    409,
  );
  await req(
    `/items/${id}/availability`,
    "POST",
    { available: true },
    owner.cookie,
  );
  assert.equal(
    (await req(`/requests/${pending.id}/accept`, "POST", {}, owner.cookie))
      .status,
    200,
  );
  await req(
    `/items/${id}/availability`,
    "POST",
    { available: false },
    owner.cookie,
  );
  await req(`/requests/${pending.id}/return`, "POST", {}, owner.cookie);
  assert.equal((await req(`/items/${id}`)).body.item.available, 0);
});
test('competing approvals allow only one active loan', async () => {
  await ready;
  const owner = await req('/register', 'POST', { name: 'Race owner', email: 'raceowner@example.com', password: 'password1' });
  const one = await req('/register', 'POST', { name: 'Borrower one', email: 'raceone@example.com', password: 'password1' });
  const two = await req('/register', 'POST', { name: 'Borrower two', email: 'racetwo@example.com', password: 'password1' });
  const item = await req('/items', 'POST', { title: 'Power Drill', category: 'Tools', condition: 'Good', description: 'A useful power drill for the community.', location: 'Campus' }, owner.cookie);
  const id = item.body.item.id;
  const dates = { start_date: '2099-01-01', end_date: '2099-01-02' };
  assert.equal((await req(`/items/${id}/requests`, 'POST', dates, one.cookie)).status, 201);
  assert.equal((await req(`/items/${id}/requests`, 'POST', dates, two.cookie)).status, 201);
  const requests = (await req('/dashboard', 'GET', null, owner.cookie)).body.incoming;
  const results = await Promise.all(requests.map(r => req(`/requests/${r.id}/accept`, 'POST', {}, owner.cookie)));
  assert.deepEqual(results.map(r => r.status).sort(), [200, 409]);
  assert.equal((await req('/dashboard', 'GET', null, owner.cookie)).body.incoming.filter(r => r.status === 'accepted').length, 1);
  const search = await req('/items?q=power%20drill&category=Tools');
  assert.ok(search.body.items.some(i => i.id === id));
});
