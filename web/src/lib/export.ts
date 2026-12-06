// Image exports of a card: its title, chart (or table) and source line as they are on screen, plus a line naming the area.
//
// The card is redrawn as plain SVG rather than wrapped in a foreignObject, so the file opens as editable shapes and text in
// Illustrator, Inkscape, PowerPoint or Word: the charts' own SVG is copied with its computed styles written onto each element, and
// the HTML around it (legends, 100% bars, donut keys, tables) becomes rectangles and text at the positions the browser laid them
// out. The fonts are embedded, so the file looks the same without them installed. PNG is that SVG drawn at 300 dpi, with the
// resolution written into the file so Word and PowerPoint place it at the size it had on screen.

const NS = "http://www.w3.org/2000/svg";
const SKIP = ".pn-actions, .pn-tools, .pn-ctl, .card-switch, .controls, .src-link, button, select, input, .dtip, .spread-btn, [data-export-skip], .maplibregl-ctrl-top-right, .maplibregl-ctrl-top-left";
const DPI = 300;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const clear = (c: string) => !c || c === "transparent" || /rgba\([^)]*,\s*0\)$/.test(c);
const firstFamily = (stack: string) => stack.split(",")[0].replace(/["']/g, "").trim();

// What replaces a canvas in an export: a picture (a data URL), or vector markup in the canvas's own pixels ({ svg }), drawn clipped
// to the canvas's box; empty markup leaves the canvas out.
export type ExportImage = string | { svg: string };
interface Ctx { ox: number; oy: number; out: string[]; families: Set<string>; measure: CanvasRenderingContext2D; bottom: number; images?: Map<Element, ExportImage> }

// Distance from the top of a line box to the baseline, for the font a text node is set in.
function ascent(c: Ctx, cs: CSSStyleDeclaration, lineH: number): number {
  c.measure.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const m = c.measure.measureText("Hg");
  const asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent;
  return (lineH - (asc + desc)) / 2 + asc;
}

function radius(v: string, w: number, h: number): number {
  const n = parseFloat(v) || 0;
  return Math.min(v.endsWith("%") ? (n / 100) * Math.min(w, h) : n, w / 2, h / 2);
}

// A left-to-right or top-to-bottom linear gradient with evenly spaced colours (a legend ramp), as an SVG gradient; its id, or
// null for any other background image.
function gradient(bg: string, c: Ctx): string | null {
  const m = bg.match(/^linear-gradient\((.*)\)$/);
  if (!m) return null;
  const parts = m[1].split(/,(?![^(]*\))/).map((p) => p.trim());
  let dir = "to bottom";
  if (/^to |deg$/.test(parts[0])) dir = parts.shift()!;
  if (!["to right", "to bottom", "90deg", "180deg"].includes(dir) || parts.length < 2 || parts.some((p) => /\s-?[\d.]+(%|px)\s*$/.test(p))) return null;
  const id = `g${c.out.length}`;
  const across = dir === "to right" || dir === "90deg";
  const stops = parts.map((col, i) => `<stop offset="${i / (parts.length - 1)}" stop-color="${col}"/>`).join("");
  c.out.push(`<defs><linearGradient id="${id}" x1="0" y1="0" x2="${across ? 1 : 0}" y2="${across ? 0 : 1}">${stops}</linearGradient></defs>`);
  return id;
}

function box(el: HTMLElement, cs: CSSStyleDeclaration, c: Ctx, root: boolean) {
  if (root) return; // the card's own frame: the export draws its own background
  const r = el.getBoundingClientRect();
  if (r.width < 0.5 || r.height < 0.5) return;
  const x = r.left - c.ox, y = r.top - c.oy, rx = radius(cs.borderTopLeftRadius, r.width, r.height);
  const op = parseFloat(cs.opacity);
  if (!clear(cs.backgroundColor) || cs.borderStyle !== "none") c.bottom = Math.max(c.bottom, r.bottom - c.oy);
  const opacity = op < 1 ? ` opacity="${op}"` : "";
  if (!clear(cs.backgroundColor)) c.out.push(`<rect x="${x}" y="${y}" width="${r.width}" height="${r.height}" rx="${rx}" fill="${cs.backgroundColor}"${opacity}/>`);
  const grad = gradient(cs.backgroundImage, c);
  if (grad) {
    c.out.push(`<rect x="${x}" y="${y}" width="${r.width}" height="${r.height}" rx="${rx}" fill="url(#${grad})"${opacity}/>`);
    c.bottom = Math.max(c.bottom, r.bottom - c.oy);
  }
  const sides = (["Top", "Right", "Bottom", "Left"] as const).map((s) => ({
    w: parseFloat(cs.getPropertyValue(`border-${s.toLowerCase()}-width`)) || 0,
    style: cs.getPropertyValue(`border-${s.toLowerCase()}-style`),
    color: cs.getPropertyValue(`border-${s.toLowerCase()}-color`),
  }));
  const shown = sides.map((s) => s.w > 0 && s.style !== "none" && s.style !== "hidden" && !clear(s.color));
  if (!shown.some(Boolean)) return;
  const dash = (s: (typeof sides)[number]) => (s.style === "dashed" ? ` stroke-dasharray="${s.w * 3} ${s.w * 2}"` : s.style === "dotted" ? ` stroke-dasharray="${s.w} ${s.w}"` : "");
  const same = shown.every(Boolean) && sides.every((s) => s.w === sides[0].w && s.color === sides[0].color && s.style === sides[0].style);
  if (same) {
    const s = sides[0], h = s.w / 2;
    c.out.push(`<rect x="${x + h}" y="${y + h}" width="${r.width - s.w}" height="${r.height - s.w}" rx="${Math.max(0, rx - h)}" fill="none" stroke="${s.color}" stroke-width="${s.w}"${dash(s)}${opacity}/>`);
    return;
  }
  const lines = [[x, y, x + r.width, y], [x + r.width, y, x + r.width, y + r.height], [x, y + r.height, x + r.width, y + r.height], [x, y, x, y + r.height]];
  sides.forEach((s, i) => {
    if (!shown[i]) return;
    const [x1, y1, x2, y2] = lines[i];
    const inset = s.w / 2, dx = i === 1 ? -inset : i === 3 ? inset : 0, dy = i === 0 ? inset : i === 2 ? -inset : 0;
    c.out.push(`<line x1="${x1 + dx}" y1="${y1 + dy}" x2="${x2 + dx}" y2="${y2 + dy}" stroke="${s.color}" stroke-width="${s.w}"${dash(s)}/>`);
  });
}

// One <text> per line the browser wrapped the node onto.
function text(node: Text, cs: CSSStyleDeclaration, c: Ctx) {
  const words = [...node.data.matchAll(/\S+/g)];
  if (!words.length) return;
  const range = document.createRange();
  const lines: { top: number; left: number; h: number; words: string[] }[] = [];
  for (const w of words) {
    range.setStart(node, w.index!);
    range.setEnd(node, w.index! + w[0].length);
    const r = range.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    const last = lines.at(-1);
    if (last && Math.abs(r.top - last.top) < 2) last.words.push(w[0]);
    else lines.push({ top: r.top, left: r.left, h: r.height, words: [w[0]] });
  }
  if (!lines.length) return;
  c.families.add(firstFamily(cs.fontFamily));
  const upper = cs.textTransform === "uppercase";
  const style = [
    `font-family:${cs.fontFamily}`, `font-size:${cs.fontSize}`, `font-weight:${cs.fontWeight}`,
    cs.fontStyle !== "normal" ? `font-style:${cs.fontStyle}` : "", cs.letterSpacing !== "normal" ? `letter-spacing:${cs.letterSpacing}` : "",
    // Tabular figures as an OpenType feature: font-variant-numeric in an SVG drawn as an image drops to a fallback font in Chromium.
    cs.fontVariantNumeric.includes("tabular-nums") ? `font-feature-settings:"tnum" 1` : "",
  ].filter(Boolean).join(";");
  const op = parseFloat(cs.opacity);
  for (const l of lines) {
    const t = l.words.join(" ");
    c.bottom = Math.max(c.bottom, l.top + l.h - c.oy);
    c.out.push(`<text x="${l.left - c.ox}" y="${l.top - c.oy + ascent(c, cs, l.h)}" fill="${cs.color}" style="${esc(style)}"${op < 1 ? ` opacity="${op}"` : ""}>${esc(upper ? t.toUpperCase() : t)}</text>`);
  }
}

// Presentation properties copied from the computed style onto each element of a chart's SVG. Inherited ones are written only where
// they change from the parent, to keep the file small.
const INHERITED = ["fill", "fill-opacity", "stroke", "stroke-width", "stroke-opacity", "stroke-dasharray", "stroke-linecap", "stroke-linejoin", "font-family", "font-size", "font-weight", "font-style", "text-anchor", "dominant-baseline", "paint-order", "visibility"];
const OWN: [string, string][] = [["opacity", "1"]];

function inlineSvg(svg: SVGSVGElement, c: Ctx): string {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const pairs = (a: Element, b: Element, parent: CSSStyleDeclaration | null) => {
    const cs = getComputedStyle(a);
    if (cs.display === "none") { b.remove(); return; }
    const decl: string[] = [];
    for (const p of INHERITED) {
      const v = cs.getPropertyValue(p);
      if (!parent || parent.getPropertyValue(p) !== v) decl.push(`${p}:${v}`);
    }
    for (const [p, d] of OWN) { const v = cs.getPropertyValue(p); if (v !== d) decl.push(`${p}:${v}`); }
    if (a instanceof SVGTextElement || a.querySelector?.("text")) c.families.add(firstFamily(cs.fontFamily));
    b.removeAttribute("class");
    if (decl.length) b.setAttribute("style", decl.join(";")); else b.removeAttribute("style");
    const ka = [...a.children], kb = [...b.children];
    ka.forEach((k, i) => kb[i] && pairs(k, kb[i], cs));
  };
  pairs(svg, clone, null);
  for (const s of clone.querySelectorAll("style, title")) s.remove();
  clone.removeAttribute("aria-hidden");
  const r = svg.getBoundingClientRect();
  c.bottom = Math.max(c.bottom, r.bottom - c.oy);
  clone.setAttribute("x", String(r.left - c.ox));
  clone.setAttribute("y", String(r.top - c.oy));
  clone.setAttribute("width", String(r.width));
  clone.setAttribute("height", String(r.height));
  clone.setAttribute("overflow", "visible");
  return new XMLSerializer().serializeToString(clone).replace(/ xmlns="http:\/\/www\.w3\.org\/2000\/svg"/, "");
}

function walk(el: Element, c: Ctx, root = false) {
  if (!root && el.matches(SKIP)) {
    // A control box can still hold a picture the caller rendered (deck.gl puts its canvas in MapLibre's top-left control box).
    for (const k of el.querySelectorAll("canvas")) if (c.images?.has(k)) walk(k, c);
    return;
  }
  const cs = getComputedStyle(el);
  if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) return;
  if (el instanceof SVGSVGElement) { c.out.push(inlineSvg(el, c)); return; }
  // A canvas (a map) goes in as a picture: the one the caller rendered for the export, or what the canvas holds now.
  if (el instanceof HTMLCanvasElement) {
    const given = c.images?.get(el);
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return;
    if (given && typeof given === "object") {
      if (given.svg) c.out.push(`<svg x="${r.left - c.ox}" y="${r.top - c.oy}" width="${r.width}" height="${r.height}" viewBox="0 0 ${r.width} ${r.height}" overflow="hidden">${given.svg}</svg>`);
      c.bottom = Math.max(c.bottom, r.bottom - c.oy);
      return;
    }
    let href = given;
    if (!href) { try { href = el.toDataURL("image/png"); } catch { return; } }
    c.out.push(`<image x="${r.left - c.ox}" y="${r.top - c.oy}" width="${r.width}" height="${r.height}" preserveAspectRatio="none" href="${href}"/>`);
    c.bottom = Math.max(c.bottom, r.bottom - c.oy);
    return;
  }
  if (el instanceof HTMLElement) box(el, cs, c, root);
  for (const n of el.childNodes) {
    if (n.nodeType === Node.TEXT_NODE) text(n as Text, cs, c);
    else if (n.nodeType === Node.ELEMENT_NODE) walk(n as Element, c);
  }
}

// The fonts the drawing uses, as @font-face rules with the font files inlined (Latin subset only).
const fontCache = new Map<string, Promise<string>>();
function dataUrl(url: string): Promise<string> {
  if (!fontCache.has(url)) {
    fontCache.set(url, fetch(url).then((r) => r.blob()).then((b) => new Promise<string>((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => res(fr.result as string);
      fr.onerror = () => rej(fr.error);
      fr.readAsDataURL(b);
    })));
  }
  return fontCache.get(url)!;
}
async function fontCss(families: Set<string>): Promise<string> {
  const out: Promise<string>[] = [];
  for (const sheet of document.styleSheets) {
    let rules: CSSRuleList;
    try { rules = sheet.cssRules; } catch { continue; }
    for (const rule of rules) {
      if (!(rule instanceof CSSFontFaceRule)) continue;
      const fam = rule.style.getPropertyValue("font-family").replace(/["']/g, "").trim();
      if (!families.has(fam)) continue;
      const range = rule.style.getPropertyValue("unicode-range");
      if (range && !/U\+0+-0*FF\b/i.test(range)) continue;
      const m = rule.style.getPropertyValue("src").match(/url\(["']?([^"')]+)["']?\)/);
      if (!m) continue;
      const url = new URL(m[1], sheet.href ?? location.href).href;
      const weight = rule.style.getPropertyValue("font-weight") || "400";
      const style = rule.style.getPropertyValue("font-style") || "normal";
      out.push(dataUrl(url).then((d) => `@font-face{font-family:"${fam}";font-style:${style};font-weight:${weight};src:url(${d}) format("woff2");}`).catch(() => ""));
    }
  }
  return (await Promise.all(out)).join("");
}

// The card as a standalone SVG document, with `foot` set as a line of small text under it.
export async function cardSvg(card: HTMLElement, foot: string, images?: Map<Element, ExportImage>): Promise<{ svg: string; width: number; height: number }> {
  // Controls marked data-export-skip are taken out of the layout while the card is read, so nothing leaves a gap where they were.
  card.classList.add("exporting");
  try {
    await new Promise((res) => requestAnimationFrame(() => res(null)));
    return await drawCard(card, foot, images);
  } finally {
    card.classList.remove("exporting");
  }
}

async function drawCard(card: HTMLElement, foot: string, images?: Map<Element, ExportImage>): Promise<{ svg: string; width: number; height: number }> {
  const r = card.getBoundingClientRect();
  const cs = getComputedStyle(card);
  const c: Ctx = { ox: r.left, oy: r.top, out: [], families: new Set(), measure: document.createElement("canvas").getContext("2d")!, bottom: 0, images };
  walk(card, c, true);
  // The source line's style, for the footer.
  const src = card.querySelector<HTMLElement>(".src");
  const fs = src ? getComputedStyle(src) : cs;
  c.families.add(firstFamily(fs.fontFamily));
  const padX = parseFloat(cs.paddingLeft) || 14;
  // The footer sits a line under whatever was drawn last, not at the card's bottom edge.
  const footSize = parseFloat(fs.fontSize) || 11;
  const footY = Math.min(c.bottom, r.height) + footSize * 1.6;
  const width = Math.round(r.width), height = Math.round(footY + (parseFloat(cs.paddingBottom) || 12));
  const fonts = await fontCss(c.families);
  const svg = [
    `<svg xmlns="${NS}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    fonts ? `<defs><style>${fonts}</style></defs>` : "",
    `<rect width="${width}" height="${height}" fill="${clear(cs.backgroundColor) ? "#ffffff" : cs.backgroundColor}"/>`,
    ...c.out,
    `<text x="${padX}" y="${footY}" fill="${fs.color}" style="${esc(`font-family:${fs.fontFamily};font-size:${fs.fontSize}`)}">${esc(foot)}</text>`,
    `</svg>`,
  ].join("\n");
  return { svg, width, height };
}

// ---- PNG -------------------------------------------------------------------------------------------------------

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
const crc32 = (b: Uint8Array) => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

// A pHYs chunk after the header says how many pixels make a metre, so the image is placed at its intended print size.
function withDpi(png: Uint8Array, dpi: number): Uint8Array<ArrayBuffer> {
  const ppm = Math.round(dpi / 0.0254);
  const chunk = new Uint8Array(21);
  const v = new DataView(chunk.buffer);
  v.setUint32(0, 9);
  chunk.set([0x70, 0x48, 0x59, 0x73], 4); // "pHYs"
  v.setUint32(8, ppm);
  v.setUint32(12, ppm);
  chunk[16] = 1; // unit: metre
  v.setUint32(17, crc32(chunk.subarray(4, 17)));
  const at = 8 + 25; // signature, then the IHDR chunk
  const out = new Uint8Array(png.length + chunk.length);
  out.set(png.subarray(0, at));
  out.set(chunk, at);
  out.set(png.subarray(at), at + chunk.length);
  return out;
}

export const EXPORT_DPI = DPI;
export async function svgToPng(svg: string, width: number, height: number): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    // An SVG image loads its embedded fonts on its own clock; give it a frame before drawing.
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    const scale = DPI / 96;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("Could not make the PNG"))), "image/png"));
    return new Blob([withDpi(new Uint8Array(await blob.arrayBuffer()), DPI)], { type: "image/png" });
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
