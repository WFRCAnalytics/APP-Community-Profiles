<script lang="ts">
  // A small two-way switch in a panel header, for charts that can be drawn more than one way (donut or bars).
  let { value = $bindable(), options, label = "Chart type" }: { value: string; options: { id: string; label: string }[]; label?: string } = $props();
</script>

<div class="mode" role="group" aria-label={label}>
  {#each options as o}<button class:long={o.label.length > 20} aria-pressed={value === o.id} onclick={() => (value = o.id)}>{o.label}</button>{/each}
</div>

