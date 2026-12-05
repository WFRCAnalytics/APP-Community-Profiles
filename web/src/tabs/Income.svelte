<script lang="ts">
  import CardSwitch from "../components/CardSwitch.svelte";
  import RateCard from "../components/RateCard.svelte";
  import ShareCard from "../components/ShareCard.svelte";
  import SubTabs from "../components/SubTabs.svelte";
  import Tiles from "../components/Tiles.svelte";
  import TrendCard from "../components/TrendCard.svelte";
  import { app } from "../lib/app.svelte";
  import { SPECS } from "../lib/specs";

  const SUBS = [{ id: "income", label: "Income" }, { id: "poverty", label: "Poverty and work" }];
  let sub = $state("income");
  // Poverty is not published below the tract, so a WFRC area is split from tracts and is the more approximate table.
  const custom = $derived(app.refs.some((r) => ["aog", "mpo", "rpo", "fws"].includes(r.type)));
  const planning = $derived(custom ? "Planning areas are split from tracts, so this is approximate." : "")
</script>

<div class="tab">
  <SubTabs items={SUBS} bind:active={sub} />
  {#if sub === "income"}
    <Tiles ids={["median_income", "low_income", "high_income", "snap"]} />
  {:else}
    <Tiles ids={["poverty", "unemployment", "labor_force", "snap"]} />
  {/if}
  {#if sub === "income"}
    <div class="g lead">
      <ShareCard title="Household income" spec={SPECS.income} note="Dollars of each year, not adjusted for inflation." />
      <TrendCard title="Median household income" id="median_income" />
      <CardSwitch items={[{ id: "low", label: "Under $25,000" }, { id: "high", label: "$100,000 or more" }, { id: "snap", label: "SNAP or assistance" }]}>
        {#snippet children(k)}
          {#if k === "low"}<TrendCard title="Households under $25,000" id="low_income" />
          {:else if k === "high"}<TrendCard title="Households at $100,000 or more" id="high_income" />
          {:else}<TrendCard title="Households on SNAP or public assistance" id="snap" />{/if}
        {/snippet}
      </CardSwitch>
    </div>
  {:else}
    <div class="g lead">
      <RateCard title="Poverty by age" spec="povertyByAge" note="Share of each age group below the poverty level. {planning}" />
      <ShareCard title="Poverty status" spec={SPECS.poverty} note={planning} />
      <TrendCard title="People below the poverty level" id="poverty" />
    </div>
  {/if}
</div>
