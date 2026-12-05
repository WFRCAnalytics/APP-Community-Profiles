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
    badge?: string;
    strip?: Strip | null;
    onspread?: () => void;
  }
  let { label, value, moe, change, meta, caution = false, method = null, compare = null, hint, badge, strip = null, onspread }: Props = $props();
</script>

<div class="tile" role="group" aria-label={label}>
  <!-- How the figure was made floats in the top-right corner: only the label's first line makes room for it, so the rows below stay in
       line with the other figures. -->
  <div class="tile-label">
    {#if method || badge}<span class="tags">
      {#if method}<Chip {method} />{/if}
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      {#if badge}<span class="chip chip-wc" tabindex="0" data-tip={hint} role="note">{badge}</span>{/if}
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
  .tile { padding: 14px 18px 6px; min-width: 0; display: grid; grid-row: span 5; grid-template-rows: subgrid; row-gap: 2px; align-content: start; color: var(--salt); }
  .tags { float: right; display: flex; gap: 4px; margin: 0 0 2px 8px; line-height: 1; }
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
  /* The chips sit in the top-right corner, so their tooltips open downward and leftward, inside the figure. */
  .tile :global(.chip)::after { left: auto; right: 0; top: calc(100% + 7px); bottom: auto; width: 290px; }
  .tile :global(.chip) { font-size: 11.5px; line-height: 1.5; background: transparent; color: var(--salt-2); border-color: var(--salt-3); }
  @media (prefers-reduced-motion: reduce) { .strip .ps, .strip .pc { transition: none; } }
</style>
