// In-memory store with the same interface as the Mongo store, for fast tests.
function createMemoryStore(books) {
  const db = books.map((b, i) => ({ _id: String(i + 1), ...b }));
  const orders = [];
  return {
    async listBooks({ q, genre } = {}) {
      return db.filter(
        (b) =>
          (!genre || b.genre === genre) &&
          (!q || `${b.title} ${b.author}`.toLowerCase().includes(q.toLowerCase()))
      );
    },
    async getBook(id) {
      return db.find((b) => b._id === String(id)) || null;
    },
    async genres() {
      return [...new Set(db.map((b) => b.genre))].sort();
    },
    async reserveStock(id, qty) {
      const b = db.find((x) => x._id === String(id));
      if (!b || b.stock < qty) return false;
      b.stock -= qty;
      return true;
    },
    async releaseStock(id, qty) {
      db.find((x) => x._id === String(id)).stock += qty;
    },
    async saveOrder(o) {
      const saved = { _id: `o${orders.length + 1}`, status: "placed", ...o };
      orders.push(saved);
      return saved;
    },
    async getOrder(id) {
      return orders.find((o) => o._id === id) || null;
    },
    async ping() {},
    _db: db,
  };
}

module.exports = { createMemoryStore };
