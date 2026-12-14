const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { createApp } = require("../src/app");
const { createMemoryStore } = require("./memoryStore");

let store;
let app;
const customer = { name: "Asha", email: "asha@example.com" };

beforeEach(() => {
  store = createMemoryStore([
    { title: "Clean Code", author: "Robert C. Martin", genre: "Programming", price: 500, stock: 3 },
    { title: "The Phoenix Project", author: "Gene Kim", genre: "DevOps", price: 300, stock: 1 },
  ]);
  app = createApp(store);
});

test("health is ok", async () => {
  const r = await request(app).get("/api/health");
  assert.equal(r.status, 200);
  assert.equal(r.body.status, "ok");
});

test("lists, searches and filters books", async () => {
  assert.equal((await request(app).get("/api/books")).body.length, 2);
  assert.equal((await request(app).get("/api/books?q=phoenix")).body[0].title, "The Phoenix Project");
  assert.equal((await request(app).get("/api/books?genre=Programming")).body.length, 1);
  assert.deepEqual((await request(app).get("/api/genres")).body, ["DevOps", "Programming"]);
});

test("unknown book is 404", async () => {
  assert.equal((await request(app).get("/api/books/999")).status, 404);
});

test("placing an order computes total and reduces stock", async () => {
  const r = await request(app)
    .post("/api/orders")
    .send({ customer, items: [{ bookId: "1", quantity: 2 }, { bookId: "2", quantity: 1 }] });
  assert.equal(r.status, 201);
  assert.equal(r.body.total, 1300);
  assert.equal(store._db[0].stock, 1);
  assert.equal(store._db[1].stock, 0);
  assert.equal((await request(app).get(`/api/orders/${r.body._id}`)).body.total, 1300);
});

test("out of stock returns 409 and rolls back earlier lines", async () => {
  const r = await request(app)
    .post("/api/orders")
    .send({ customer, items: [{ bookId: "1", quantity: 1 }, { bookId: "2", quantity: 5 }] });
  assert.equal(r.status, 409);
  assert.equal(store._db[0].stock, 3, "stock for the first line was released");
});

test("rejects bad input", async () => {
  const bad = [
    { items: [{ bookId: "1", quantity: 1 }] },
    { customer: { name: "A", email: "nope" }, items: [{ bookId: "1", quantity: 1 }] },
    { customer, items: [] },
    { customer, items: [{ bookId: "1", quantity: 0 }] },
  ];
  for (const body of bad) assert.equal((await request(app).post("/api/orders").send(body)).status, 400);
});

test("exposes prometheus metrics", async () => {
  await request(app).get("/api/books");
  const r = await request(app).get("/metrics");
  assert.match(r.text, /http_requests_total/);
});
