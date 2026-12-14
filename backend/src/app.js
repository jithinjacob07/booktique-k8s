const express = require("express");
const cors = require("cors");
const { placeOrder, OrderError } = require("./orders");
const { register, metricsMiddleware, ordersPlaced } = require("./metrics");

/** Build the Express app around a data store, so tests can pass an in-memory one. */
function createApp(store) {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "100kb" }));
  app.use(metricsMiddleware);

  const api = express.Router();

  api.get("/health", async (_req, res) => {
    try {
      await store.ping();
      res.json({ status: "ok", version: process.env.APP_VERSION || "dev" });
    } catch {
      res.status(503).json({ status: "database unavailable" });
    }
  });

  api.get("/books", async (req, res, next) => {
    try {
      const q = typeof req.query.q === "string" ? req.query.q.slice(0, 100) : undefined;
      const genre = typeof req.query.genre === "string" ? req.query.genre : undefined;
      res.json(await store.listBooks({ q, genre }));
    } catch (err) {
      next(err);
    }
  });

  api.get("/books/:id", async (req, res, next) => {
    try {
      const book = await store.getBook(req.params.id);
      if (!book) return res.status(404).json({ error: "book not found" });
      res.json(book);
    } catch (err) {
      next(err);
    }
  });

  api.get("/genres", async (_req, res, next) => {
    try {
      res.json(await store.genres());
    } catch (err) {
      next(err);
    }
  });

  api.post("/orders", async (req, res, next) => {
    try {
      const order = await placeOrder(store, req.body || {});
      ordersPlaced.inc();
      res.status(201).json(order);
    } catch (err) {
      next(err);
    }
  });

  api.get("/orders/:id", async (req, res, next) => {
    try {
      const order = await store.getOrder(req.params.id);
      if (!order) return res.status(404).json({ error: "order not found" });
      res.json(order);
    } catch (err) {
      next(err);
    }
  });

  app.use("/api", api);

  app.get("/metrics", async (_req, res) => {
    res.set("Content-Type", register.contentType);
    res.send(await register.metrics());
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err instanceof OrderError) return res.status(err.status).json({ error: err.message });
    console.error(err);
    res.status(500).json({ error: "internal error" });
  });

  return app;
}

module.exports = { createApp };
