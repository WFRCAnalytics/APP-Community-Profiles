<script lang="ts">
  import type { Method } from "../lib/format";
  import Chip from "./Chip.svelte";
  import Icon from "./Icon.svelte";
  import { site } from "../lib/site";

  interface Props {
    label: string;
    value: string;
    meta?: string;
    method?: Method | null;
    compare?: { label: string; value: string } | null;
    hint?: string;
    spark?: { x: number; y: number }[];
    badge?: string;
    onspread?: () => void;
  }
  const W = 64, H = 26;
  const path = $derived.by(() => {
    if (spark.length < 2) return null;
    const xs = spark.map((p) => p.x), ys = spark.map((p) => p.y);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const px = (x: number) => 2 + ((x - x0) / (x1 - x0 || 1)) * (W - 4);
    const py = (y: number) => H - 3 - ((y - y0) / (y1 - y0 || 1)) * (H - 6);
    return { d: spark.map((p, i) => `${i ? "L" : "M"}${px(p.x).toFixed(1)},${py(p.y).toFixed(1)}`).join(""), cx: px(xs.at(-1)!), cy: py(ys.at(-1)!) };
  });
  let { label, value, meta = "", method = null, compare = null, hint, spark = [], badge, onspread }: Props = $props();
</script>

<div class="tile" role="group" aria-label={label}>
  <div class="tile-top">
    <div class="tile-label" title={hint ?? label}>{label}</div>
    {#if onspread}<button class="spread-btn" onclick={onspread} aria-label="{label} across the {site.peers.label}" title="See across the {site.peers.label}"><Icon name="scatter" size={13} /></button>{/if}
  </div>
  <div class="tile-row">
    <div class="tile-number">{value}</div>
    {#if path}
      <svg class="spark" viewBox="0 0 {W} {H}" width={W} height={H} role="img" aria-label="Trend {badge ? spark[0].x : spark[0].x - 4} to {spark.at(-1)!.x}">
        <path d={path.d} fill="none" stroke="var(--accent)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
        <circle cx={path.cx} cy={path.cy} r="2.4" fill="var(--accent)" />
      </svg>
    {/if}
  </div>
  <div class="tile-meta">{#if meta}<span>{meta}</span>{/if}{#if method}<Chip {method} />{/if}{#if badge}<!-- svelte-ignore a11y_no_noninteractive_tabindex --><span class="chip chip-wc" tabindex="0" data-tip={hint} role="note">{badge}</span>{/if}</div>
  <div class="tile-compare">
    {#if compare}<i class="dot cmp"></i><span>{compare.label}</span> <b>{compare.value}</b>{/if}
  </div>
</div>

<style>
  .tile-top { display: flex; align-items: flex-start; gap: 4px; }
  .tile-top .tile-label { flex: 1; min-width: 0; }
  .spread-btn { flex: none; border: 0; background: transparent; color: var(--muted); border-radius: 6px; padding: 3px; margin: -3px -4px 0 0; display: grid; place-items: center; cursor: pointer; opacity: 0.7; }
  .spread-btn:hover { opacity: 1; color: var(--text); background: var(--surface-2); }
  .spread-btn:focus-visible { opacity: 1; outline: 2px solid var(--focus); outline-offset: 1px; }
</style>
