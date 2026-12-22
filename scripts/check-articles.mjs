// Asks Wikipedia whether every title in docs/articles.js is a real article under exactly that name.
import { ARTICLES } from "../docs/articles.js";
let bad = 0;
for (let i = 0; i < ARTICLES.length; i += 50) {
  const params = new URLSearchParams({ action: "query", titles: ARTICLES.slice(i, i + 50).join("|"), redirects: "1", prop: "pageprops", ppprop: "disambiguation", format: "json", formatversion: "2" });
  const { query } = await (await fetch(`https://en.wikipedia.org/w/api.php?${params}`)).json();
  for (const r of query.redirects ?? []) { bad++; console.log(`${r.from} is now called ${r.to}`); }
  for (const p of query.pages) if (p.missing || p.pageprops) { bad++; console.log(`${p.title} is ${p.missing ? "missing" : "a list of meanings"}`); }
}
console.log(bad ? `${bad} to fix` : `All ${ARTICLES.length} articles are fine`);
process.exitCode = bad ? 1 : 0;
