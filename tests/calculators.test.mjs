import test from "node:test";
import assert from "node:assert/strict";
import { tools } from "../src/lib/calculator-list.mjs";
import { compute } from "../src/lib/calculator-results.mjs";
const p = {
  date: "1990-05-09",
  time: "04:20",
  latitude: 28.61,
  longitude: 77.21,
  offset: 5.5,
};
const q = { ...p, date: "2026-05-10" };
const run = (slug, value = "Alice", second = "Sam") =>
  compute(slug, p, q, { value, second, year: 2026 }, "2026-05-10");
test("Every listed tool has a unique route and produces a report", () => {
  assert.equal(new Set(tools.map((t) => t.slug)).size, 27);
  for (const t of tools) {
    const result = run(
      t.slug,
      { mobile: "9876543210", vehicle: "0213" }[t.form] || "Alice",
    );
    assert.ok(result.natal || result.rows?.length || result.length, t.slug);
    assert.doesNotMatch(JSON.stringify(result), /undefined|null|NaN/, t.slug);
  }
});
test("Name systems, repeated letters, master numbers and invalid names", () => {
  assert.equal(run("destiny-number", "AZ")[0][1], 9);
  assert.equal(run("destiny-number", "ABH")[0][1], 11);
  assert.deepEqual(
    run("name-numerology", "Z").map((r) => r[1]),
    [7, 8],
  );
  assert.equal(run("flames", "Anna", "Nana")[2][1], 0);
  assert.equal(run("flames", "ABC", "AB")[0][1], "Siblings");
  assert.throws(() => run("love", "    "));
  assert.throws(() => run("friendship", "234"));
  for (const slug of ["friendship", "love"])
    assert.equal(
      run(slug, "Pia", "Hari")[0][1],
      run(slug, "Hari", "Pia")[0][1],
    );
});
test("Birth date, annual cycle and digit sums", () => {
  assert.equal(run("age")[0][1], "36 years, 0 months, 1 day");
  assert.equal(run("personal-year")[1][1], 6);
  assert.equal(run("mulank")[0][1], 9);
  assert.equal(run("lucky-vehicle-number", "0012").at(-1)[1], 3);
  assert.throws(() => run("mobile-number-numerology", "1"));
  assert.equal(run("mobile-number-numerology", "9876543210")[1][1], 9);
});
test("Transit planets change while natal ascendant stays fixed", () => {
  const natal = run("birth-natal-chart").natal;
  const { transit, rows } = run("transit-chart");
  assert.equal(transit.rising, natal.rising);
  assert.notEqual(transit.moon, natal.moon);
  assert.equal(rows.length, 9);
  assert.equal(
    run("ishta-devata")[1][1],
    run("atmakaraka-and-darakaraka")[0][1],
  );
});
