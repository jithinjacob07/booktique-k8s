const mongoose = require("mongoose");
const { createApp } = require("./app");
const { createMongoStore } = require("./store/mongoStore");
const seedBooks = require("./seed");

const PORT = Number(process.env.PORT || 5000);
const MONGO_URL = process.env.MONGO_URL || "mongodb://localhost:27017/booktique";

async function main() {
  await mongoose.connect(MONGO_URL, { serverSelectionTimeoutMS: 10000 });
  const store = createMongoStore();

  if ((await store.countBooks()) === 0) {
    await store.insertBooks(seedBooks);
    console.log(`Seeded ${seedBooks.length} books`);
  }

  const server = createApp(store).listen(PORT, () => console.log(`API listening on :${PORT}`));

  // Graceful shutdown: Kubernetes sends SIGTERM before killing a pod during a rollout.
  const shutdown = () => {
    console.log("Shutting down");
    server.close(() => mongoose.disconnect().then(() => process.exit(0)));
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
