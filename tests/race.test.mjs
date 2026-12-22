import assert from "node:assert/strict";
import test from "node:test";
import { ARTICLES } from "../docs/articles.js";
import { clock, dailyPair, randomPair, rankLinks, sameTitle, shareText } from "../docs/race.js";

test("article list has no repeats or blanks", () => {
  assert.equal(new Set(ARTICLES).size, ARTICLES.length);
  assert.ok(ARTICLES.every((t) => t && t === t.trim()));
});
test("the daily race is fixed for a date, varies between dates and never repeats an article", () => {
  assert.deepEqual(dailyPair("2026-12-22", ARTICLES), dailyPair("2026-12-22", ARTICLES));
  const seen = new Set();
  for (let d = 0; d < 365; d++) { const [a, b] = dailyPair(new Date(Date.UTC(2027, 0, 1 + d)).toISOString().slice(0, 10), ARTICLES); assert.ok(a && b && a !== b); seen.add(`${a}>${b}`); }
  assert.ok(seen.size > 355, `only ${seen.size} different races in a year`);
});
test("random races use two different articles, even at the edges", () => {
  for (const r of [0, 0.5, 0.999999]) { const [a, b] = randomPair(ARTICLES, () => r); assert.ok(a && b && a !== b); }
});
test("titles match whatever the case or underscores", () => {
  assert.ok(sameTitle("Black_hole", "black Hole"));
  assert.ok(!sameTitle("Black hole", "Black holes"));
});
test("clock", () => { assert.equal(clock(0), "0:00"); assert.equal(clock(61_900), "1:01"); assert.equal(clock(3_600_000), "60:00"); });
test("the bot takes the target when it can see it", () => {
  assert.equal(rankLinks(["Star", "black Hole"], [0.99, 0.1], "Black hole", ["Sun"])[0].title, "black Hole");
});
test("the bot never revisits a page", () => {
  assert.deepEqual(rankLinks(["Star", "Fruit"], [0.9, 0.1], "Black hole", ["Fruit", "Star"]), []);
});
test("the bot avoids words it has just seen and likes words in the target", () => {
  assert.equal(rankLinks(["Banana bread", "Energy"], [0.5, 0.45], "Black hole", ["Banana", "Banana split"])[0].title, "Energy");
  assert.equal(rankLinks(["Black body", "Energy"], [0.45, 0.5], "Black hole", ["Banana"])[0].title, "Black body");
});
test("share text", () => {
  const race = { from: "Cat", to: "Moon", path: ["Cat", "Egypt", "Moon"], ms: 65_000, daily: true };
  assert.equal(shareText(race, "https://x"), "Today's Wikirace: Cat to Moon in 2 clicks, 1:05.\nhttps://x");
  assert.match(shareText({ ...race, bot: { won: true, ms: 9000 } }, ""), /bot got there first/);
  assert.match(shareText({ ...race, bot: { won: false } }, ""), /I beat the bot/);
});
