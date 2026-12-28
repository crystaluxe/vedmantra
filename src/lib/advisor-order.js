// Stable ties preserve the server's recommended order.
export function byAvailability(profiles, sort = "") {
  return [...profiles].sort(
    (a, b) =>
      Number(!!b.online) - Number(!!a.online) ||
      (sort === "price"
        ? a.price - b.price
        : sort === "rating"
          ? b.rating - a.rating
          : 0),
  );
}
export function completeOrder(profiles, ids) {
  const remaining = new Set(profiles.map((p) => p.id).sort((a, b) => a - b));
  return [...ids.filter((id) => remaining.delete(id)), ...remaining];
}
export function validOrder(profiles, ids) {
  return (
    Array.isArray(ids) &&
    ids.length === profiles.length &&
    new Set(ids).size === ids.length &&
    profiles.every((p) => ids.includes(p.id))
  );
}
