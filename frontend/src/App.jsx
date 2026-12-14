import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import BookCard from "./BookCard.jsx";
import Cart from "./Cart.jsx";

export default function App() {
  const [books, setBooks] = useState([]);
  const [genres, setGenres] = useState([]);
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("");
  const [cart, setCart] = useState({}); // bookId -> quantity
  const [cartOpen, setCartOpen] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    const params = {};
    if (query) params.q = query;
    if (genre) params.genre = genre;
    api
      .books(params)
      .then((b) => {
        setBooks(b);
        setError("");
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    api.genres().then(setGenres).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(load, 250); // debounce typing
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, genre]);

  const byId = useMemo(() => Object.fromEntries(books.map((b) => [b._id, b])), [books]);
  const count = Object.values(cart).reduce((a, b) => a + b, 0);

  const add = (id) => setCart((c) => ({ ...c, [id]: Math.min((c[id] || 0) + 1, byId[id]?.stock ?? 1) }));
  const setQty = (id, qty) =>
    setCart((c) => {
      const next = { ...c };
      if (qty <= 0) delete next[id];
      else next[id] = qty;
      return next;
    });

  return (
    <>
      <header className="top">
        <div className="wrap row">
          <h1>Booktique</h1>
          <button className="cart-btn" onClick={() => setCartOpen(true)}>
            Cart <span>{count}</span>
          </button>
        </div>
      </header>

      <section className="hero">
        <div className="wrap">
          <h2>Books for builders, dreamers and readers.</h2>
          <div className="filters">
            <input
              id="search"
              type="search"
              placeholder="Search by title or author"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <select id="genre" value={genre} onChange={(e) => setGenre(e.target.value)}>
              <option value="">All genres</option>
              {genres.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <main className="wrap">
        {error && <p className="error">Couldn't load books: {error}</p>}
        {!error && !loading && books.length === 0 && <p className="muted">No books match that search.</p>}
        <div className="grid">
          {books.map((b) => (
            <BookCard key={b._id} book={b} inCart={cart[b._id] || 0} onAdd={() => add(b._id)} />
          ))}
        </div>
      </main>

      {cartOpen && (
        <Cart
          cart={cart}
          books={byId}
          setQty={setQty}
          onClose={() => setCartOpen(false)}
          onOrdered={() => {
            setCart({});
            load();
          }}
        />
      )}

      <footer className="wrap muted">Booktique · built by Jithin Jacob Mathew</footer>
    </>
  );
}
