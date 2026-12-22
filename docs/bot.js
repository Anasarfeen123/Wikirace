import { article } from "./wiki.js";
import { rankLinks, sameTitle } from "./race.js";

const READING = 6000; // ms spent on each page, so a person can keep up
const LIMIT = 30;
let worker, nextId = 0;
const waiting = new Map();
let onProgress = () => {};

function similarity(links, target) {
  if (!worker) {
    worker = new Worker("bot-worker.js", { type: "module" });
    worker.onmessage = ({ data }) => {
      if (data.progress !== undefined) return onProgress(data.progress);
      const { resolve, reject } = waiting.get(data.id);
      waiting.delete(data.id);
      data.error ? reject(new Error(data.error)) : resolve(data.similarity);
    };
    worker.onerror = (e) => { worker = null; for (const { reject } of waiting.values()) reject(new Error(e.message || "The bot could not load")); waiting.clear(); };
  }
  return new Promise((resolve, reject) => { waiting.set(++nextId, { resolve, reject }); worker.postMessage({ id: nextId, links, target }); });
}

export function wake(progress) {
  onProgress = progress;
  return similarity(["Earth"], "Moon");
}

// Runs until it arrives, gets stuck or is stopped. Calls `update` after each move.
export async function runBot({ from, to, about, signal, update }) {
  const bot = { path: [from], choices: [], won: false, stuck: false, ms: 0 };
  const meaning = about ? `${to}: ${about}` : to; // "Black hole: Compact astronomical body" keeps it off "Black Sea"
  const started = performance.now();
  try {
    while (!signal.aborted && bot.path.length <= LIMIT) {
      const arrived = performance.now();
      const page = await article(bot.path.at(-1));
      const ranked = rankLinks(page.links, await similarity(page.links, meaning), to, bot.path);
      await new Promise((done) => setTimeout(done, Math.max(0, READING - (performance.now() - arrived))));
      if (signal.aborted) return bot;
      if (!ranked.length) break;
      const next = await article(ranked[0].title); // follows redirects to the real title
      if (signal.aborted) return bot;
      bot.path.push(next.title);
      bot.choices.push(ranked.slice(0, 3).map(({ title, similarity }) => ({ title, similarity })));
      bot.ms = performance.now() - started;
      bot.won = sameTitle(next.title, to);
      update(bot);
      if (bot.won) return bot;
    }
  } catch { /* lost its connection: treat as stuck */ }
  bot.stuck = !signal.aborted;
  update(bot);
  return bot;
}
