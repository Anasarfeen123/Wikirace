// The rules, with no page or network code, so they can be tested on their own.

export const sameTitle = (a, b) => a.replaceAll("_", " ").toLowerCase() === b.replaceAll("_", " ").toLowerCase();

export function clock(ms) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
export const clicks = (n) => `${n} ${n === 1 ? "click" : "clicks"}`;

export const dayKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

// The same two articles for everyone on a given date.
export function dailyPair(key, articles) {
  let h = 2166136261;
  const next = (text) => { for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ (h >>> 13)) >>> 0; };
  const from = next(key) % articles.length;
  const to = (from + 1 + (next("to") % (articles.length - 1))) % articles.length;
  return [articles[from], articles[to]];
}
export function randomPair(articles, random = Math.random) {
  const from = Math.floor(random() * articles.length);
  return [articles[from], articles[(from + 1 + Math.floor(random() * (articles.length - 1))) % articles.length]];
}

const words = (title) => new Set(title.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean));

// The bot's choice. `similarity` holds one number per link: how close its meaning is to the target.
// Sharing a word with the target helps; repeating words from the last few pages hurts, which stops it going in circles.
export function rankLinks(links, similarity, target, path) {
  const goal = words(target), seen = new Set(path), recent = new Map();
  for (const title of path.slice(-4)) for (const w of words(title)) if (w.length > 3 && !goal.has(w)) recent.set(w, (recent.get(w) ?? 0) + 1);
  return links
    .map((title, i) => {
      let score = similarity[i];
      for (const w of words(title)) score += goal.has(w) ? 0.2 / goal.size : -0.15 * (recent.get(w) ?? 0);
      return { title, score: sameTitle(title, target) ? Infinity : score, similarity: similarity[i] };
    })
    .filter((l) => !seen.has(l.title))
    .sort((a, b) => b.score - a.score);
}

export function shareText({ from, to, path, ms, daily, bot }, url) {
  const vs = bot ? (bot.won && bot.ms < ms ? " The bot got there first." : " I beat the bot.") : "";
  return `${daily ? "Today's Wikirace" : "Wikirace"}: ${from} to ${to} in ${clicks(path.length - 1)}, ${clock(ms)}.${vs}\n${url}`;
}
