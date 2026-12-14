class OrderError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Place an order: validate input, reserve stock for each line, and save.
 * If any line runs out of stock, stock already reserved is given back (manual rollback).
 */
async function placeOrder(store, { customer, items }) {
  if (!customer || !customer.name || !EMAIL_RE.test(customer.email || "")) {
    throw new OrderError("customer name and a valid email are required");
  }
  if (!Array.isArray(items) || items.length === 0) {
    throw new OrderError("order must contain at least one item");
  }

  // Merge duplicate lines for the same book.
  const merged = new Map();
  for (const { bookId, quantity } of items) {
    const qty = Number(quantity);
    if (!bookId || !Number.isInteger(qty) || qty < 1 || qty > 20) {
      throw new OrderError("each item needs a bookId and a quantity between 1 and 20");
    }
    merged.set(String(bookId), (merged.get(String(bookId)) || 0) + qty);
  }

  const lines = [];
  const reserved = [];
  try {
    for (const [bookId, quantity] of merged) {
      const book = await store.getBook(bookId);
      if (!book) throw new OrderError(`book ${bookId} not found`, 404);
      const ok = await store.reserveStock(book._id, quantity);
      if (!ok) throw new OrderError(`not enough stock for "${book.title}"`, 409);
      reserved.push([book._id, quantity]);
      lines.push({ bookId: book._id, title: book.title, price: book.price, quantity });
    }
  } catch (err) {
    for (const [id, qty] of reserved) await store.releaseStock(id, qty);
    throw err;
  }

  const total = Math.round(lines.reduce((sum, l) => sum + l.price * l.quantity, 0) * 100) / 100;
  return store.saveOrder({ customer: { name: customer.name, email: customer.email }, items: lines, total });
}

module.exports = { placeOrder, OrderError };
