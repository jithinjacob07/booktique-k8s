const mongoose = require("mongoose");
const { Book, Order } = require("../models");

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Data access backed by MongoDB. The memory store in tests implements the same methods. */
function createMongoStore() {
  return {
    async listBooks({ q, genre } = {}) {
      const filter = {};
      if (genre) filter.genre = genre;
      if (q) {
        const re = new RegExp(escapeRegex(q), "i");
        filter.$or = [{ title: re }, { author: re }];
      }
      return Book.find(filter).sort({ title: 1 }).lean();
    },
    async getBook(id) {
      if (!mongoose.isValidObjectId(id)) return null;
      return Book.findById(id).lean();
    },
    async genres() {
      return (await Book.distinct("genre")).sort();
    },
    /** Atomically take stock; returns false if not enough is left. */
    async reserveStock(id, quantity) {
      const res = await Book.updateOne({ _id: id, stock: { $gte: quantity } }, { $inc: { stock: -quantity } });
      return res.modifiedCount === 1;
    },
    async releaseStock(id, quantity) {
      await Book.updateOne({ _id: id }, { $inc: { stock: quantity } });
    },
    async saveOrder(order) {
      return (await Order.create(order)).toObject();
    },
    async getOrder(id) {
      if (!mongoose.isValidObjectId(id)) return null;
      return Order.findById(id).lean();
    },
    async countBooks() {
      return Book.countDocuments();
    },
    async insertBooks(books) {
      await Book.insertMany(books);
    },
    async ping() {
      await mongoose.connection.db.admin().ping();
    },
  };
}

module.exports = { createMongoStore };
