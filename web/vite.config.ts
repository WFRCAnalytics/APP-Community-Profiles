import { createReadStream, cpSync, existsSync, statSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { svelte } from "@sveltejs/vite-plugin-svelte";

const here = dirname(fileURLToPath(import.meta.url));
const DATA = resolve(here, "../data");
// Only what the app reads is served and published; boundaries and crosswalk tables stay out.
const PUBLISHED = ["acs", "bea", "gpi", "lodes", "pep", "qcew", "meta", "web", "wfrc"]; // data/source/ (copies of the raw source files) is never published
const TYPES: Record<string, string> = { ".parquet": "application/octet-stream", ".geojson": "application/geo+json", ".json": "application/json" };

// Serves ../data at /data/ (with byte ranges, like GitHub Pages) in `vite dev` and `vite preview`, and copies it into dist/data on build.
function dataPlugin(): Plugin {
  const middleware = (req: any, res: any, next: any) => {
    const url = decodeURIComponent((req.url ?? "").split("?")[0]);
    const m = url.match(/^(?:.*?)\/data\/(.+)$/);
    if (!m) return next();
    const file = normalize(join(DATA, m[1]));
    const top = m[1].split("/")[0];
    if (!file.startsWith(DATA) || !PUBLISHED.includes(top) || !TYPES[extname(file)] || !existsSync(file)) return next();
    const size = statSync(file).size;
    res.setHeader("Content-Type", TYPES[extname(file)]);
    res.setHeader("Accept-Ranges", "bytes");
    const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range ?? "");
    if (range) {
      const start = range[1] ? +range[1] : size - +range[2];
      const end = range[1] && range[2] ? Math.min(+range[2], size - 1) : size - 1;
      res.statusCode = 206;
      res.setHeader("Content-Range", `bytes ${start}-${end}/${size}`);
      res.setHeader("Content-Length", end - start + 1);
      createReadStream(file, { start, end }).pipe(res);
    } else {
      res.setHeader("Content-Length", size);
      createReadStream(file).pipe(res);
    }
  };
  let outDir = "dist";
  return {
    name: "profiles-data",
    configureServer: (s) => void s.middlewares.use(middleware),
    configurePreviewServer: (s) => void s.middlewares.use(middleware),
    configResolved: (c) => void (outDir = resolve(c.root, c.build.outDir)),
    closeBundle() {
      for (const top of PUBLISHED) {
        const from = join(DATA, top);
        if (!existsSync(from)) continue;
        for (const name of readdirSync(from, { recursive: true, encoding: "utf8" })) {
          const src = join(from, name);
          if (!TYPES[extname(src)] || !statSync(src).isFile()) continue;
          const dest = join(outDir, "data", top, name);
          mkdirSync(dirname(dest), { recursive: true });
          cpSync(src, dest);
        }
      }
    },
  };
}

// DuckDB's WebAssembly engine is the largest file of the load (36 MB as built; about 7 MB gzipped). Not every host compresses .wasm (the
// official site's does not), so the build writes a gzipped copy next to each engine file (lib/db.ts unzips it in the browser) and the
// page starts fetching the "eh" one (the bundle every current browser picks) from an inline script, before the app's own scripts have
// arrived. The fetch is kept for the app to use: a plain preload hint is not shared with the worker that loads the engine, so each
// file was downloaded twice. The file name carries a hash, so the script is written from the bundle rather than by hand.
function engineAssets(): Plugin {
  return {
    name: "profiles-engine-assets",
    apply: "build",
    generateBundle(_, bundle) {
      for (const [name, file] of Object.entries(bundle)) {
        if (file.type !== "asset" || !/duckdb-(eh|mvp).*\.wasm$/.test(name)) continue;
        this.emitFile({ type: "asset", fileName: `${name}.gz`, source: gzipSync(file.source as Uint8Array, { level: 9 }) });
      }
    },
    transformIndexHtml: {
      order: "post",
      handler(_html, ctx) {
        const eh = Object.keys(ctx.bundle ?? {}).find((f) => /duckdb-eh.*\.wasm$/.test(f));
        if (!eh) return [];
        // The engine is kept in the browser's cache storage for 30 days (the reader gets the newest build about once a month, and
        // never downloads it again in between, whatever the host's cache headers say); a file left by an older build is removed.
        const js = `(function(){var u=new URL("./${eh}.gz",location.href).href,K="wfrc-profiles-engine",D=30*864e5;` +
          `function get(){return fetch(u).then(function(r){return r.ok?r:Promise.reject()})}` +
          `window.__engine=!window.caches?get():caches.open(K).then(function(c){return c.keys().then(function(ks){ks.forEach(function(k){if(k.url!==u)c.delete(k)});` +
          `return c.match(u)}).then(function(m){if(m&&Date.now()-Number(m.headers.get("x-stored"))<D)return m;` +
          `return get().then(function(r){var h=new Headers(r.headers);h.set("x-stored",String(Date.now()));` +
          `c.put(u,new Response(r.clone().body,{headers:h})).catch(function(){});return r})})}).catch(get)})();`;
        return [{ tag: "script", children: js, injectTo: "head-prepend" as const }];
      },
    },
  };
}

// Which site this build is for: "release" (the official site, built by the FTP deploy) or anything else (the development site on GitHub
// Pages, and local runs). Only a release build can be indexed by search engines; every other build tells them to stay away.
// (The same VITE_CHANNEL reaches the app as import.meta.env.VITE_CHANNEL; see lib/release.ts.)
function channel(): Plugin {
  return {
    name: "profiles-channel",
    transformIndexHtml: () => (process.env.VITE_CHANNEL === "release" ? [] : [{ tag: "meta", attrs: { name: "robots", content: "noindex, nofollow" }, injectTo: "head" }]),
  };
}

// BASE is configurable for the Pages deploy (e.g. /APP-Community-Profiles/). The default "./" keeps every URL relative.
export default defineConfig({
  base: process.env.BASE ?? "./",
  plugins: [svelte(), dataPlugin(), engineAssets(), channel()],
  server: { port: 5173, host: true, fs: { allow: [".."] } }, // host: true listens on IPv4 and IPv6, so both localhost and 127.0.0.1 work
  preview: { port: 4173, host: true },
  build: { target: "es2022", chunkSizeWarningLimit: 1500 },
  test: { include: ["src/**/*.test.ts"], environment: "node" },
});
