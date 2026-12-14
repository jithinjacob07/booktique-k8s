async function request(path, options) {
  const res = await fetch(`/api${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  books: (params = {}) => request(`/books?${new URLSearchParams(params)}`),
  genres: () => request("/genres"),
  placeOrder: (order) => request("/orders", { method: "POST", body: JSON.stringify(order) }),
};

export const rupees = (n) => `₹${Number(n).toLocaleString("en-IN")}`;
