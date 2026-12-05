<script lang="ts" module>
  // A peer strip: every comparable area as a tick, lowest to highest (0 to 100), the selected area and the compared one marked.
  export interface Strip { ticks: number[]; sel: number | null; cmp: number | null; n: number; noun: string }
</script>

<script lang="ts">
  // One key figure on the area plate: its label, the value with its margin, the change since the last non-overlapping 5-year period,
  // where the area sits among its peers (click for "Across the region"), and the compared area's value. A chip appears only when
  // the value is not a published Census figure, or its margin is large.
  import type { Method } from "../lib/format";
  import Chip from "./Chip.svelte";
  import Icon from "./Icon.svelte";
  import { TARGETS, layer } from "../lib/layer.svelte";
  import type { Source } from "../lib/sources";

  interface Props {
    label: string;
    value: string;
    moe?: string;
    change?: { text: string; since: string };
    meta?: string;
    caution?: boolean;
    method?: Method | null;
    compare?: { label: string; value: string } | null;
    hint?: string;
    strip?: Strip | null;
    onspread?: () => void;
    source?: Source;
    fid?: string; // the figure's id, for the chart it leads to (TARGETS)
  }
  let { label, value, moe, change, meta, caution = false, method = null, compare = null, hint, strip = null, onspread, source, fid }: Props = $props();

  // The figure's entry in the Sources panel, and the chart it leads to when that chart is on the same page.
  let node: HTMLElement | undefined = $state();
  $effect(() => {
    if (!source) return;
    const r = layer.add({ title: label, group: "figure", source, el: () => node });
    return r.remove;
  });
  // Where a click leads: the figure's own chart, on whichever tab and behind whichever switch it is (TARGETS), or else a chart on
  // this page that draws the same table.
  const goal = $derived(fid ? TARGETS[fid] : undefined);
  const local = $derived(!goal && source ? layer.chartFor(source) : undefined);
  const target = $derived(goal ? { title: (Array.isArray(goal.title) ? goal.title[0] : goal.title).replace(/ to$/, "") } : local ? { title: local.title } : undefined);
  const jump = () => (goal ? layer.goTo(goal) : local && layer.reveal(local));
</script>

<div class="tile" class:goes={!!target} role="group" aria-label={label} bind:this={node}>
  {#if target}<button class="go" aria-label="{label}: go to the chart {target.title}" onclick={jump}><Icon name="arrow-up-right" size={16} /></button>{/if}
  <!-- How the figure was made floats in the top-right corner: only the label's first line makes room for it, so the rows below stay in
       line with the other figures. -->
  <div class="tile-label">
    {#if method}<span class="tags">
      {#if method}<Chip {method} />{/if}
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    </span>{/if}<span title={hint ?? label}>{label}</span>
  </div>
  <div class="v"><span class="tile-number">{value}</span>{#if moe}<span class="moe">{moe}</span>{/if}</div>
  <div class="chg">
    {#if change}<b>{change.text}</b> {change.since}{:else if meta}{meta}{/if}
    {#if caution}<span class="warn" title="The margin of error is more than 30 percent of the estimate">Use with caution</span>{/if}
  </div>
  {#if strip}
    <button class="strip" onclick={onspread} disabled={!onspread} aria-label="{label}: where {compare ? "the two areas sit" : "this area sits"} among {strip.n} {strip.noun}. Open the full view." title="Among {strip.n} {strip.noun}, lowest to highest">
      {#each strip.ticks as t}<i style="left:{t}%"></i>{/each}
      {#if strip.cmp != null}<span class="pc" style="left:{strip.cmp}%"></span>{/if}
      {#if strip.sel != null}<span class="ps" style="left:{strip.sel}%"></span>{/if}
    </button>
  {:else}
    <div class="strip-none"></div>
  {/if}
  {#if compare}<div class="tile-compare"><i class="dot cmp"></i><span>{compare.label}</span><b>{compare.value}</b></div>{/if}
</div>

<style>
  /* Each figure's five rows (label, value, change, strip, compared value) sit on the row of figures' shared grid, so a label that
     wraps to more lines moves the whole row down together and every value, change and strip stays in line. */
  /* A figure whose chart is on this page is one big button behind its contents: a soft tint and an arrow on hover, a small press on
     click, and the chart answers with a ring. The strip and chips stay their own controls above it. */
  .go { position: absolute; inset: 4px; z-index: 0; border: 0; border-radius: 12px; background: transparent; cursor: pointer; color: #8ec5ea; transition: background 0.2s; }
  .go :global(svg) { position: absolute; right: 10px; top: 10px; opacity: 0; transform: translate(-5px, 5px); transition: opacity 0.2s, transform 0.2s; }
  .go:hover, .go:focus-visible { background: rgb(255 255 255 / 7%); }
  .go:hover :global(svg), .go:focus-visible :global(svg) { opacity: 1; transform: none; }
  .go:focus-visible { outline: 2px solid #8ec5ea; outline-offset: -2px; }
  .tile.goes { transition: transform 0.12s; }
  .tile.goes:has(> .go:active) { transform: scale(0.98); }
  .goes > :not(.go) { position: relative; z-index: 1; pointer-events: none; }
  .goes .tags, .goes .strip { pointer-events: auto; }
  /* A method chip in the corner steps aside on hover to make room for the arrow. */
  .goes .tags { transition: transform 0.2s; }
  .goes:has(> .go:hover) .tags, .goes:has(> .go:focus-visible) .tags { transform: translateX(-22px); }
  @media (prefers-reduced-motion: reduce) { .go, .go :global(svg), .tile.goes, .goes .tags { transition: none; } }
  .tile { position: relative; padding: 14px 18px 6px; min-width: 0; display: grid; grid-row: span 5; grid-template-rows: subgrid; row-gap: 2px; align-content: start; color: var(--salt); }
  /* Lifted so the chip's centre meets the centre of the label's capitals (measured: the chip otherwise sits 2px low). */
  .tags { float: right; display: flex; gap: 4px; margin: -2px 0 2px 8px; line-height: 1; }
  .tile-label { font-size: 14px; color: var(--salt-2); line-height: 1.3; }
  .v { display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap; }
  .tile-number { font: 800 clamp(24px, 2.1vw, 32px)/1.05 var(--f-display); letter-spacing: -0.02em; color: var(--salt); white-space: nowrap; }
  .moe { font-size: 13px; color: var(--salt-2); }
  .chg { font-size: 14px; color: var(--salt-2); display: flex; flex-wrap: wrap; align-items: center; gap: 2px 6px; min-height: 22px; }
  .chg b { color: var(--salt); font-weight: 700; }
  .warn { font-size: 13px; font-weight: 600; color: #ffd9a0; border: 1px solid rgb(255 217 160 / 45%); border-radius: 99px; padding: 0 8px; }
  .strip { position: relative; display: block; width: 100%; height: 26px; margin: 8px 0 2px; border: 0; background: transparent; padding: 0; cursor: pointer; }
  .strip:disabled { cursor: default; }
  .strip i { position: absolute; top: 8px; width: 1.5px; height: 10px; background: var(--salt-3); transform: translateX(-50%); }
  .strip:hover:not(:disabled) i { background: var(--salt-2); }
  .strip .ps, .strip .pc { position: absolute; top: 5px; width: 16px; height: 16px; border-radius: 50%; transform: translateX(-50%); transition: left 0.45s cubic-bezier(0.2, 0.8, 0.2, 1); }
  .strip .ps { background: #fff; box-shadow: 0 0 0 3px var(--frame); }
  .strip .pc { border: 3px solid var(--brine-on-frame); background: var(--frame); }
  .strip-none { height: 8px; }
  .tile-compare { display: flex; align-items: center; gap: 7px; font-size: 14px; color: var(--salt-2); min-width: 0; padding-bottom: 6px; }
  .tile-compare span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .tile-compare b { margin-left: auto; color: var(--brine-on-frame); font-weight: 700; white-space: nowrap; }
  .tile :global(.chip) { font-size: 11px; font-weight: 600; padding: 0.36em 7px; line-height: 1; background: transparent; color: var(--salt-2); border-color: var(--salt-3); }
  @media (prefers-reduced-motion: reduce) { .strip .ps, .strip .pc { transition: none; } }
</style>
