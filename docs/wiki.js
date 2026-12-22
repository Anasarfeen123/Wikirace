// Reads Wikipedia directly from the browser. No server and no account.
const API = "https://en.wikipedia.org/w/api.php";

async function ask(params) {
  const url = `${API}?${new URLSearchParams({ format: "json", formatversion: "2", origin: "*", ...params })}`;
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
      if (res.ok) return await res.json();
      if (res.status === 429 && attempt < 2) await new Promise((done) => setTimeout(done, 1000 * Math.min(10, +res.headers.get("Retry-After") || 3)));
      throw new Error(`Wikipedia answered ${res.status}`);
    } catch (err) {
      if (attempt === 2) throw err;
      await new Promise((done) => setTimeout(done, 700 * (attempt + 1)));
    }
  }
}

// The article's proper title and one-line description, or null if there isn't one.
export async function lookUp(title) {
  const { query } = await ask({ action: "query", titles: title, redirects: "1", prop: "description|pageprops", ppprop: "disambiguation" });
  const page = query?.pages?.[0];
  if (!page || page.missing || page.invalid || page.ns !== 0) return null;
  return { title: page.title, about: page.description ?? "", list: page.pageprops?.disambiguation !== undefined };
}

export async function suggest(text) {
  const [, titles] = await ask({ action: "opensearch", search: text, limit: "8", namespace: "0" });
  return titles;
}

const REMOVE = `style, script, link, meta, iframe, object, embed, form, input, .mw-editsection, .toc, .navbox, .navbox-styles, .reflist, .references, .mw-references-wrap,
  sup.reference, .sistersitebox, .side-box, .noprint, .metadata, .ambox, .authority-control, .mw-empty-elt, .portalbox, .shortdescription, .refbegin, audio, video, #coordinates`;
const KEEP = new Set(["class", "id", "title", "alt", "src", "srcset", "width", "height", "colspan", "rowspan", "dir", "lang", "data-title"]);
const IMAGES = /^https:\/\/([a-z]+\.)?wikimedia\.org\/|^https:\/\/en\.wikipedia\.org\//;

const pages = new Map();
export function article(title) {
  if (!pages.has(title)) {
    const loading = load(title);
    pages.set(title, loading);
    loading.catch(() => pages.delete(title));
    if (pages.size > 60) pages.delete(pages.keys().next().value);
  }
  return pages.get(title);
}

async function load(title) {
  const { parse, error } = await ask({ action: "parse", page: title, redirects: "1", prop: "text|links", disableeditsection: "1", disabletoc: "1" });
  if (error) throw new Error(error.info);
  const real = new Set(parse.links.filter((l) => l.ns === 0 && l.exists).map((l) => l.title));
  const body = new DOMParser().parseFromString(parse.text, "text/html").body;
  body.querySelectorAll(REMOVE).forEach((n) => n.remove());
  dropEmptySections(body);

  const links = new Set();
  for (const a of body.querySelectorAll("a")) {
    const href = a.getAttribute("href") ?? "";
    let to = null;
    if (href.startsWith("/wiki/")) { try { to = decodeURIComponent(href.slice(6).split("#")[0]).replaceAll("_", " "); } catch { /* not a title */ } }
    if (to && real.has(to) && to !== parse.title) {
      const button = document.createElement("a");
      button.setAttribute("href", "#");
      button.dataset.title = to;
      button.append(...a.childNodes);
      a.replaceWith(button);
      links.add(to);
    } else a.replaceWith(...a.childNodes); // files, other sites, missing pages: plain content
  }
  for (const node of body.querySelectorAll("*")) {
    for (const { name } of [...node.attributes]) if (!KEEP.has(name) && !(name === "href" && node.dataset.title)) node.removeAttribute(name);
    if (node.localName === "img") {
      node.src = node.getAttribute("src")?.replace(/^\/\//, "https://") ?? "";
      if (!IMAGES.test(node.src)) node.remove();
      node.srcset = (node.getAttribute("srcset") ?? "").replace(/(^|,\s*)\/\//g, "$1https://");
      node.loading = "lazy";
    }
    if (node.id) node.id = `w-${node.id}`; // never clash with the game's own ids
  }
  return { title: parse.title, nodes: [...body.childNodes], links: [...links] };
}

// "References", "External links" and the like are left empty by the clean-up.
function dropEmptySections(body) {
  for (const heading of [...body.querySelectorAll(".mw-heading, h2, h3")].reverse()) {
    if (heading.parentElement?.classList.contains("mw-heading")) continue;
    const next = heading.nextElementSibling;
    const level = (n) => +(n.localName.match(/^h(\d)$/)?.[1] ?? n.querySelector("h2,h3,h4,h5")?.localName[1] ?? 9);
    if (!next || (next.matches(".mw-heading, h2, h3") && level(next) <= level(heading))) heading.remove();
  }
}
