<script lang="ts">
  // The summary across topics: the key figures, the Wasatch Choice progress measures by theme, and the two longest trends.
  // The map has its own tab (Map, last in the rail).
  import CardSwitch from "../components/CardSwitch.svelte";
  import GrowthCard from "../components/GrowthCard.svelte";
  import ProgressSummary from "../components/ProgressSummary.svelte";
  import Tiles from "../components/Tiles.svelte";
  import TrendCard from "../components/TrendCard.svelte";
</script>

<div class="tab">
  <Tiles ids={["pop", "households", "median_age", "median_income", "median_rent", "median_value"]} />
  <div class="g" style="grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr) minmax(0,1fr)">
    <ProgressSummary />
    <CardSwitch items={[{ id: "pop", label: "Residents" }, { id: "hh", label: "Households" }, { id: "jobs", label: "Jobs" }]}>
      {#snippet children(k)}
        {#if k === "pop"}<GrowthCard measure="pop" title="Residents to 2050" />
        {:else if k === "hh"}<GrowthCard measure="hh" title="Households to 2050" />
        {:else}<GrowthCard measure="jobs" title="Jobs to 2050" />{/if}
      {/snippet}
    </CardSwitch>
    <TrendCard title="Median household income over time" id="median_income" />
  </div>
</div>
