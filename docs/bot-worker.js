// Turns article titles into vectors with a small language model, off the main thread.
const LIBRARY = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1";
const known = new Map();
let model;

async function load() {
  const { env, pipeline } = await import(LIBRARY);
  env.allowLocalModels = false;
  return pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2", {
    dtype: "q8",
    progress_callback: (p) => { if (p.status === "progress" && p.file.endsWith(".onnx")) postMessage({ progress: Math.round(p.progress) }); },
  });
}

async function embed(titles) {
  const fresh = titles.filter((t) => !known.has(t));
  for (let i = 0; i < fresh.length; i += 48) {
    const batch = fresh.slice(i, i + 48);
    const out = await model(batch, { pooling: "mean", normalize: true });
    const size = out.dims[1];
    batch.forEach((t, n) => known.set(t, out.data.slice(n * size, (n + 1) * size)));
  }
  return titles.map((t) => known.get(t));
}

onmessage = async ({ data: { id, links, target } }) => {
  try {
    model ??= await load();
    const [goal, ...vectors] = await embed([target, ...links]);
    postMessage({ id, similarity: vectors.map((v) => v.reduce((sum, x, i) => sum + x * goal[i], 0)) });
  } catch (err) { postMessage({ id, error: String(err?.message ?? err) }); }
};
