<script lang="ts">
  // The two-icon switch in a panel header: the chosen year (bars) or the history (line). Only panels with a useful history show it.
  import Icon from "./Icon.svelte";
  let { value = $bindable() }: { value: "snapshot" | "trend" } = $props();
</script>

<div class="vs" role="group" aria-label="View">
  <button aria-pressed={value === "snapshot"} data-hint="Snapshot: the chosen year" aria-label="Snapshot" onclick={() => (value = "snapshot")}><Icon name="chart-bars" size={14} /></button>
  <button aria-pressed={value === "trend"} data-hint="Trend: every year" aria-label="Trend" onclick={() => (value = "trend")}><Icon name="chart-line" size={14} /></button>
</div>

