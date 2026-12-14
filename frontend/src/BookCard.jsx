import { rupees } from "./api";

export default function BookCard({ book, inCart, onAdd }) {
  const soldOut = book.stock === 0;
  const maxed = inCart >= book.stock;
  return (
    <article className="card">
      <div className="cover" style={{ background: book.cover }}>
        <span>{book.title}</span>
        <small>{book.author}</small>
      </div>
      <div className="info">
        <span className="genre">{book.genre}</span>
        <h3>{book.title}</h3>
        <p className="muted">{book.author}</p>
        <div className="row">
          <strong>{rupees(book.price)}</strong>
          <button onClick={onAdd} disabled={soldOut || maxed}>
            {soldOut ? "Sold out" : maxed ? "All in cart" : "Add to cart"}
          </button>
        </div>
        {book.stock > 0 && book.stock <= 5 && <p className="low">Only {book.stock} left</p>}
      </div>
    </article>
  );
}
