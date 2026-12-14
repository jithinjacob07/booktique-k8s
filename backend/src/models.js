const mongoose = require("mongoose");

const bookSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    author: { type: String, required: true, trim: true },
    genre: { type: String, required: true, index: true },
    price: { type: Number, required: true, min: 0 },
    stock: { type: Number, required: true, min: 0 },
    cover: { type: String, default: "#2541ff" }, // colour used for the generated cover
  },
  { timestamps: true }
);
bookSchema.index({ title: "text", author: "text" });

const orderSchema = new mongoose.Schema(
  {
    customer: {
      name: { type: String, required: true },
      email: { type: String, required: true },
    },
    items: [
      {
        bookId: { type: mongoose.Schema.Types.ObjectId, ref: "Book", required: true },
        title: String,
        price: Number,
        quantity: { type: Number, min: 1 },
      },
    ],
    total: { type: Number, required: true },
    status: { type: String, enum: ["placed", "shipped", "delivered"], default: "placed" },
  },
  { timestamps: true }
);

module.exports = {
  Book: mongoose.model("Book", bookSchema),
  Order: mongoose.model("Order", orderSchema),
};
