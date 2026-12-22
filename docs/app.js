import { ARTICLES } from "./articles.js";
import { runBot, wake } from "./bot.js";
import { clicks, clock, dailyPair, dayKey, randomPair, sameTitle, shareText } from "./race.js";
import { article, lookUp, suggest } from "./wiki.js";

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...children) => { const n = Object.assign(document.createElement(tag), props); n.append(...children); return n; };
const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ } };
const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };

const today = dailyPair(dayKey(new Date()), ARTICLES);
let race = null;

function screen(id) {
  for (const s of ["lobby", "game", "end"]) $(s).hidden = s !== id;
  scrollTo(0, 0);
}

// Lobby ------------------------------------------------------------------

const isToday = () => sameTitle($("from").value, today[0]) && sameTitle($("to").value, today[1]);
function fit(input) {
  // Long titles shrink to stay on one line.
  input.style.setProperty("--fit", Math.min(1, 13 / Math.max(1, input.value.length)));
}
function describe() {
  const daily = isToday();
  const done = daily && (read("races") ?? []).find((r) => r.day === dayKey(new Date()) && r.daily);
  $("kind").textContent = !daily ? "" : done ? `Today's race. You did it in ${clicks(done.clicks)}, ${clock(done.ms)}.` : "Today's race, the same for everyone. Or type your own articles.";
  $("today").hidden = daily;
  $("problem").textContent = "";
}
function setPair([from, to]) {
  $("from").value = from;
  $("to").value = to;
  fit($("from"));
  fit($("to"));
  describe();
}
for (const id of ["from", "to"]) {
  let timer;
  $(id).addEventListener("input", (e) => {
    fit(e.target);
    describe();
    clearTimeout(timer);
    if (e.inputType === "insertReplacementText" || e.target.value.length < 2) return;
    timer = setTimeout(async () => {
      try { $(`${id}-list`).replaceChildren(...(await suggest(e.target.value)).map((value) => el("option", { value }))); } catch { /* suggestions are optional */ }
    }, 200);
  });
  $(id).addEventListener("focus", (e) => e.target.select());
}
$("shuffle").onclick = () => setPair(randomPair(ARTICLES));
$("today").onclick = () => setPair(today);

function lobby() {
  race = null;
  document.title = "Wikirace";
  const races = read("races") ?? [];
  $("past").hidden = !races.length;
  $("past-list").replaceChildren(...races.slice(0, 5).map((r) => el("li", {},
    el("button", { type: "button", className: "link", textContent: `${r.from} to ${r.to}`, onclick: () => { setPair([r.from, r.to]); scrollTo(0, 0); } }),
    el("span", { textContent: `${clicks(r.clicks)}, ${clock(r.ms)}` }))));
  describe();
  screen("lobby");
}

$("setup").addEventListener("submit", async (e) => {
  e.preventDefault();
  const daily = isToday(), withBot = $("bot").checked, button = $("start");
  const fail = (text, field) => { $("problem").textContent = text; field?.focus(); };
  button.disabled = true;
  button.textContent = "Getting ready…";
  $("problem").textContent = "";
  try {
    const typed = [$("from"), $("to")].map((i) => i.value.trim());
    const [from, to] = await Promise.all(typed.map(lookUp));
    if (!from) return fail(`Wikipedia has no article called "${typed[0]}". Check the spelling or pick a suggestion.`, $("from"));
    if (!to) return fail(`Wikipedia has no article called "${typed[1]}". Check the spelling or pick a suggestion.`, $("to"));
    if (to.list) return fail(`"${to.title}" is a list of meanings. Pick a specific article to finish on.`, $("to"));
    if (from.title === to.title) return fail("Those are the same article. Pick two different ones.", $("to"));
    const first = await article(from.title);
    if (withBot) {
      button.textContent = "Waking the bot…";
      try { await wake((p) => { button.textContent = `Waking the bot, ${p}%`; }); } catch { return fail("The bot didn't load. Check your connection, or untick it and race alone."); }
    }
    begin({ from: from.title, to: to.title, about: to.about, daily, withBot }, first);
  } catch { fail("Wikipedia didn't answer. Check your connection and try again."); } finally {
    button.disabled = false;
    button.textContent = "Start race";
  }
});

// Racing -----------------------------------------------------------------

function begin(setup, first) {
  race = { ...setup, path: [setup.from], moves: [setup.from], started: performance.now(), stop: new AbortController(), bot: null, busy: false };
  $("goal").textContent = race.to;
  $("goal-about").textContent = race.about;
  $("bot-side").hidden = !race.withBot;
  $("bot-line").textContent = "";
  document.title = `Find ${race.to}`;
  history.pushState({ racing: true }, "");
  screen("game");
  open(first);
  drawBot({ path: [race.from] });
  tick();
  const mine = race;
  if (race.withBot) runBot({ from: race.from, to: race.to, about: race.about, signal: race.stop.signal, update: (bot) => { mine.bot = bot; if (race === mine && !mine.over) drawBot(bot); } });
}

function tick() {
  if (!race || race.over) return;
  $("time").textContent = clock(performance.now() - race.started);
  setTimeout(tick, 250);
}

const stops = (path, to) => path.map((title, i) => el("li", { textContent: title, className: sameTitle(title, to) ? "arrived" : i === path.length - 1 ? "here" : "" }));
function drawBot(bot) {
  if (!race.withBot) return;
  $("bot-route").replaceChildren(...stops(bot.path, race.to));
  $("bot-line").textContent = bot.won ? `The bot got there in ${clicks(bot.path.length - 1)}. You can still finish.` : bot.stuck ? "The bot is stuck. Take your time." : `The bot is reading ${bot.path.at(-1)}.`;
}

function open(page) {
  $("title").textContent = page.title;
  $("trouble").textContent = "";
  $("body").replaceChildren(...page.nodes.map((n) => n.cloneNode(true)));
  for (const a of $("body").querySelectorAll("a[data-title]")) if (race.moves.includes(a.dataset.title)) a.classList.add("visited");
  $("credit").replaceChildren("Text from ", el("a", { href: `https://en.wikipedia.org/wiki/${encodeURIComponent(page.title.replaceAll(" ", "_"))}`, target: "_blank", rel: "noopener", textContent: `the Wikipedia article "${page.title}"` }), ", CC BY-SA 4.0. References are left out.");
  $("clicks").textContent = clicks(race.moves.length - 1);
  $("back").disabled = race.path.length < 2;
  $("route").replaceChildren(...stops(race.moves, race.to));
  $("route").lastChild.scrollIntoView({ block: "nearest" });
  scrollTo(0, 0);
  $("article").focus({ preventScroll: true });
}

// `path` is where Back leads; `moves` is every page seen, which is what counts.
async function go(title, back = false) {
  if (!race || race.over || race.busy) return;
  const mine = race;
  race.busy = true;
  $("article").classList.add("loading");
  try {
    const page = await article(title);
    if (race !== mine || mine.over) return;
    race.moves.push(page.title);
    back ? race.path.pop() : race.path.push(page.title);
    if (sameTitle(page.title, race.to)) return finish(true);
    open(page);
  } catch { if (race === mine) { $("trouble").textContent = `"${title}" didn't load. Click it again, or try another link.`; scrollTo(0, 0); } } finally {
    mine.busy = false;
    $("article").classList.remove("loading");
  }
}
const goBack = () => { if (race?.path.length > 1) go(race.path.at(-2), true); };

$("body").addEventListener("click", (e) => {
  const a = e.target.closest("a");
  if (!a) return;
  e.preventDefault();
  if (a.dataset.title) go(a.dataset.title);
});
$("back").onclick = goBack;
$("quit").onclick = () => finish(false);
// The browser's own Back button goes back one article too, instead of losing the race.
addEventListener("popstate", () => {
  if (!race) return;
  if (race.over || race.path.length < 2) { race.stop.abort(); return lobby(); }
  history.pushState({ racing: true }, "");
  goBack();
});

// Finish -----------------------------------------------------------------

function finish(won) {
  race.over = true;
  race.ms = performance.now() - race.started;
  race.stop.abort();
  const { bot, moves, ms, from, to } = race;
  const beaten = bot?.won;
  $("verdict").textContent = !won ? `${to} got away.` : beaten ? `You made it, but the bot was faster.` : race.withBot ? "You beat the bot." : `You found ${to}.`;
  $("detail").textContent = won ? `${from} to ${to} in ${clicks(moves.length - 1)} and ${clock(ms)}.` : `You stopped after ${clicks(moves.length - 1)} and ${clock(ms)}.`;
  $("share").hidden = !won;
  $("share").textContent = "Share this race";
  $("end-you").replaceChildren(...stops(moves, to));
  $("end-bot-side").hidden = !race.withBot;
  if (race.withBot) {
    const path = bot?.path ?? [from];
    $("bot-head").textContent = beaten ? `Bot, ${clicks(path.length - 1)} in ${clock(bot.ms)}` : `Bot, still looking after ${clicks(path.length - 1)}`;
    $("end-bot").replaceChildren(...stops(path, to).map((li, i) => {
      const options = bot?.choices[i];
      if (options) li.append(el("small", { textContent: `Best links: ${options.map((o) => `${o.title} ${Math.max(0, o.similarity).toFixed(2)}`).join(", ")}` }));
      return li;
    }));
  }
  if (won) save("races", [{ from, to, clicks: moves.length - 1, ms: Math.round(ms), daily: race.daily, day: dayKey(new Date()) }, ...(read("races") ?? [])].slice(0, 30));
  document.title = "Wikirace";
  screen("end");
  $("verdict").focus();
}
$("share").onclick = async () => {
  const url = `${location.origin}${location.pathname}?${new URLSearchParams({ from: race.from, to: race.to })}`;
  const text = shareText({ ...race, path: race.moves }, url);
  try {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) return await navigator.share({ text });
    await navigator.clipboard.writeText(text);
    $("share").textContent = "Copied, paste it anywhere";
  } catch (err) { if (err.name !== "AbortError") prompt("Copy this:", text); }
};
$("again").onclick = () => { setPair([race.from, race.to]); lobby(); };
$("new").onclick = () => { setPair(randomPair(ARTICLES)); lobby(); };

const asked = new URLSearchParams(location.search);
setPair(asked.get("from") && asked.get("to") ? [asked.get("from").slice(0, 120), asked.get("to").slice(0, 120)] : today);
if (asked.has("from")) { history.replaceState(null, "", location.pathname); if (!isToday()) $("kind").textContent = "A friend sent you this race."; }
const intro = $("kind").textContent;
lobby();
$("kind").textContent = intro;
