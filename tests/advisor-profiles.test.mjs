import test from "node:test";
import assert from "node:assert/strict";
import {profiles, profileFor} from "../src/lib/advisor-profiles.mjs";

test("each advisor has an individual focus, introduction, question and prep tip", () => {
  const entries = Object.entries(profiles);
  assert.equal(entries.length,26);
  for (const field of ["focus","about","question","tip"])
    assert.equal(new Set(entries.map(([,copy]) => copy[field])).size,entries.length);
  for (const [id,copy] of entries) {
    assert.ok(copy.about.includes(copy.name));
    assert.ok(copy.question.endsWith("?"));
    assert.equal(profileFor({id,name:copy.name,skills:copy.skills}),copy);
    assert.equal(profileFor({id,name:"Replacement",skills:copy.skills}),null);
    assert.equal(profileFor({id,name:copy.name,skills:"Other"}),null);
    assert.equal(copy.rating,undefined);
    assert.equal(copy.orders,undefined);
  }
  assert.equal(profileFor({id:99}),null);
});
