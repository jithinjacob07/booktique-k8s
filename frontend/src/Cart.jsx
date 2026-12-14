import { useState } from "react";
import { api, rupees } from "./api";

export default function Cart({ cart, books, setQty, onClose, onOrdered }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState({ state: "idle" });

  const lines = Object.entries(cart)
    .filter(([id]) => books[id])
    .map(([id, qty]) => ({ book: books[id], qty }));
  const total = lines.reduce((s, l) => s + l.book.price * l.qty, 0);

  const submit = async (e) => {
    e.preventDefault();
    setStatus({ state: "sending" });
    try {
      const order = await api.placeOrder({
        customer: { name, email },
        items: lines.map((l) => ({ bookId: l.book._id, quantity: l.qty })),
      });
      setStatus({ state: "done", order });
      onOrdered();
    } catch (err) {
      setStatus({ state: "error", message: err.message });
    }
  };

  return (
    <div className="overlay" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="row">
          <h2>Your cart</h2>
          <button className="ghost" onClick={onClose} aria-label="Close cart">
            ✕
          </button>
        </div>

        {status.state === "done" ? (
          <div className="done">
            <h3>Order placed</h3>
            <p>
              Order <code>{status.order._id}</code> for {rupees(status.order.total)} is confirmed.
            </p>
            <button onClick={onClose}>Keep browsing</button>
          </div>
        ) : lines.length === 0 ? (
          <p className="muted">Your cart is empty.</p>
        ) : (
          <>
            <ul className="lines">
              {lines.map(({ book, qty }) => (
                <li key={book._id}>
                  <div>
                    <strong>{book.title}</strong>
                    <span className="muted">{rupees(book.price)} each</span>
                  </div>
                  <div className="qty">
                    <button onClick={() => setQty(book._id, qty - 1)} aria-label="Decrease">
                      −
                    </button>
                    <span>{qty}</span>
                    <button
                      onClick={() => setQty(book._id, Math.min(qty + 1, book.stock))}
                      aria-label="Increase"
                      disabled={qty >= book.stock}
                    >
                      +
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <p className="total">
              Total <strong>{rupees(total)}</strong>
            </p>
            <form onSubmit={submit}>
              <label htmlFor="name">Name</label>
              <input id="name" required value={name} onChange={(e) => setName(e.target.value)} />
              <label htmlFor="email">Email</label>
              <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              {status.state === "error" && <p className="error">{status.message}</p>}
              <button type="submit" disabled={status.state === "sending"}>
                {status.state === "sending" ? "Placing order…" : "Place order"}
              </button>
            </form>
          </>
        )}
      </aside>
    </div>
  );
}
