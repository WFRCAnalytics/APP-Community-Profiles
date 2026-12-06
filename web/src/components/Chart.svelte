<script lang="ts">
  // Hosts a chart built by a plain function. It fills its panel and redraws when the panel resizes or the theme changes.
  // A chart is drawn to the panel's height, but what it adds around the plot (a legend that wraps onto several rows, a note) is only
  // estimated when it is drawn. So once it is on the page the drawing is measured, and if it is taller than the panel it is drawn
  // again with the plot shorter by the difference (up to twice), so no panel ever needs a scrollbar.
  import { palette, theme, type Palette } from "../lib/theme.svelte";

  let { draw, label }: { draw: (width: number, height: number, pal: Palette) => Element; label: string } = $props();
  let box: HTMLDivElement | undefined = $state();
  let width = $state(0);
  let height = $state(0);

  $effect(() => {
    if (!box || width < 120 || height < 60) return;
    theme.resolved; // redraw on theme change
    try {
      const w = Math.floor(width), h = Math.floor(height), pal = palette();
      box.replaceChildren(draw(w, h, pal));
      for (let i = 0, ask = h; i < 2; i++) {
        const drawn = (box.firstElementChild as HTMLElement | null)?.getBoundingClientRect().height ?? 0;
        const over = Math.ceil(drawn - box.clientHeight);
        if (over <= 0 || ask - over < 60) break;
        ask -= over;
        box.replaceChildren(draw(w, ask, pal));
      }
      // The wrapper is the one labelled image; the drawing inside is presentational (the numbers are in the table view).
      for (const svg of box.querySelectorAll("svg")) svg.setAttribute("aria-hidden", "true");
      for (const n of box.querySelectorAll("[aria-label]")) n.removeAttribute("aria-label");
    } catch (e) {
      box.textContent = `Could not draw this chart: ${e instanceof Error ? e.message : e}`;
      console.error(e);
    }
  });
</script>

<div class="chart" role="img" aria-label="{label}. The numbers are in the table view." bind:this={box} bind:clientWidth={width} bind:clientHeight={height}></div>
