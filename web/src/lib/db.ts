// DuckDB-WASM, bundled with the app (no CDN). It reads the committed parquet files over HTTP: by byte range where
// the server supports it (GitHub Pages does, and so do `vite dev` and `vite preview`), whole files otherwise.
import * as duckdb from "@duckdb/duckdb-wasm";
import mvpWasm from "@duckdb/duckdb-wasm/dist/duckdb-mvp.wasm?url";
import mvpWorker from "@duckdb/duckdb-wasm/dist/duckdb-browser-mvp.worker.js?url";
import ehWasm from "@duckdb/duckdb-wasm/dist/duckdb-eh.wasm?url";
import ehWorker from "@duckdb/duckdb-wasm/dist/duckdb-browser-eh.worker.js?url";

export interface Db {
  db: duckdb.AsyncDuckDB;
  conn: duckdb.AsyncDuckDBConnection;
}

const absolute = (url: string) => new URL(url, document.baseURI).href;

// Data files held in memory (see prefetch): the same path, but the name DuckDB knows the copy by.
const held = new Set<string>();
const hosted = (path: string) => new URL(`data/${path}`, document.baseURI).href;

// Every data URL is relative to the page, so the app works from any base path or a plain static server. A file prefetched into the
// engine's memory is named instead of fetched.
export const dataUrl = (path: string) => (held.has(path) ? `mem/${path}` : hosted(path));

// The small files the first screen reads: with them in memory the engine needs no requests of its own (each file it reads over HTTP
// costs several round trips, one after another). Sizes are in the tens of KB; the large per-city tables stay on byte-range reads.
const TOPICS = ["commute", "education", "employment", "households", "housing", "income", "population", "social"];
const SMALL_TYPES = ["aog", "mpo", "tdm", "rpo", "fws", "county", "state"];   // types whose ACS tables are 1.4 MB or less in all
const ALWAYS = [
  "meta/geographies", "meta/variables", "meta/area_counties", "meta/centroids", "meta/lodes_variables", "meta/qcew_codes",
  "pep/state", "pep/areas", "pep/county", "gpi/projections", "gpi/estimates", "bea/employment",
  "wfrc/progress", "wfrc/housing_units", "wfrc/projections", "qcew/county", "qcew/areas", "qcew/state",
  "lodes/wac/county", "lodes/rac/county", "lodes/wac/state", "lodes/rac/state",
  ...TOPICS.map((t) => `acs/${t}/state`),
];
function firstScreenFiles(): string[] {
  const type = new URLSearchParams(location.hash.slice(1)).get("type") || "aog";
  return [...ALWAYS, ...(SMALL_TYPES.includes(type) && type !== "state" ? TOPICS.map((t) => `acs/${t}/${type}`) : [])].map((p) => `${p}.parquet`);
}
// Started before the engine is, so the downloads overlap. A file that cannot be fetched is simply read over HTTP later.
const fetchFiles = (paths: string[]) => Promise.all(paths.map(async (p) => {
  try { const r = await fetch(hosted(p)); return r.ok ? ([p, new Uint8Array(await r.arrayBuffer())] as const) : null; } catch { return null; }
}));

declare global { interface Window { __engine?: Promise<Response | void> } }

// The engine's WebAssembly module. In the build it is the gzipped copy (about a fifth of the size, and the same on every host), fetched by
// the page's first script if that had started (index.html); anywhere else, or if that fails, the plain file.
async function engineModule(plain: string): Promise<string> {
  if (!import.meta.env.PROD || typeof DecompressionStream !== "function") return plain;
  try {
    const early = /duckdb-eh/.test(plain) ? window.__engine : undefined;
    const res = (await early) || (await fetch(`${plain}.gz`));
    if (!res.ok) throw new Error(`status ${res.status}`);
    let bytes = new Uint8Array(await res.arrayBuffer());
    // A server that adds "Content-Encoding: gzip" to .gz files has already unzipped it.
    if (bytes[0] === 0x1f && bytes[1] === 0x8b) bytes = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
    return URL.createObjectURL(new Blob([bytes], { type: "application/wasm" }));
  } catch (e) {
    console.warn("Could not use the compressed engine; fetching the plain file:", e);
    return plain;
  }
}

export async function openDb(): Promise<Db> {
  const files = fetchFiles(firstScreenFiles());
  const bundle = await duckdb.selectBundle({
    mvp: { mainModule: absolute(mvpWasm), mainWorker: absolute(mvpWorker) },
    eh: { mainModule: absolute(ehWasm), mainWorker: absolute(ehWorker) },
  });
  const worker = new Worker(bundle.mainWorker!);
  const db = new duckdb.AsyncDuckDB(new duckdb.ConsoleLogger(duckdb.LogLevel.WARNING), worker);
  await db.instantiate(await engineModule(bundle.mainModule), bundle.pthreadWorker);
  // allowFullHTTPReads keeps servers without range support (a plain `python -m http.server`) working.
  await db.open({ filesystem: { allowFullHTTPReads: true } });
  for (const f of await files) {
    if (!f) continue;
    await db.registerFileBuffer(`mem/${f[0]}`, f[1]);
    held.add(f[0]);
  }
  return { db, conn: await db.connect() };
}

const num = (x: unknown) => (typeof x === "bigint" ? Number(x) : x);

// The tables for all of an area type (every city, county or workshop area) are read whole, by several queries in a row; read over HTTP each
// query downloads the file again (a city's page fetched the 2.7 MB population table six times). The first query to name one keeps it in
// the engine's memory for the rest. Smaller than MAX only; other files are read by byte range as before.
const KEEP = /^(acs\/[a-z]+|lodes\/(wac|rac))\/(place|county|fws)\.parquet$/, MAX = 6_000_000;
const loading = new Map<string, Promise<void>>();
function keep(h: Db, path: string): Promise<void> {
  if (!loading.has(path)) loading.set(path, (async () => {
    try {
      const r = await fetch(hosted(path));
      if (!r.ok || Number(r.headers.get("content-length") ?? 0) > MAX) { r.body?.cancel(); return; }
      const b = new Uint8Array(await r.arrayBuffer());
      if (b.length > MAX) return;
      await h.db.registerFileBuffer(`mem/${path}`, b);
      held.add(path);
    } catch { /* read over HTTP instead */ }
  })());
  return loading.get(path)!;
}
const FILE_URL = /'(https?:\/\/[^']*?\/data\/([^']+\.parquet))'/g;
async function fromMemory(h: Db, text: string): Promise<string> {
  const want = [...text.matchAll(FILE_URL)].map((m) => m[2]).filter((p) => KEEP.test(p));
  if (!want.length) return text;
  await Promise.all(want.map((p) => keep(h, p)));
  return text.replace(FILE_URL, (m, _url, p) => (held.has(p) ? `'mem/${p}'` : m));
}

// Run SQL and return plain objects (BigInt turned into Number).
export async function sql<T = Record<string, any>>(handle: Db, text: string): Promise<T[]> {
  const result = await handle.conn.query(await fromMemory(handle, text));
  return result.toArray().map((row) => {
    const o = row.toJSON();
    for (const k of Object.keys(o)) o[k] = num(o[k]);
    return o as T;
  });
}
