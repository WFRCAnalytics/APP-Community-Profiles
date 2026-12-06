<script lang="ts">
  // Economy: jobs located here and the industries they are in, the workforce's education, income and poverty, and (where BLS QCEW
  // covers the area: counties, the state, the WFRC region, Morgan RPO) business establishments, pay and participation.
  import SubTabs from "../components/SubTabs.svelte";
  import Education from "../topics/Education.svelte";
  import Income from "../topics/Income.svelte";
  import Jobs from "../topics/Jobs.svelte";
  import { app } from "../lib/app.svelte";

  const QCEW_TYPES = ["county", "state", "aog", "rpo"];
  const SUBS = $derived([
    { id: "jobs", label: "Jobs" }, { id: "industries", label: "Industries" }, { id: "workforce", label: "Workforce" },
    { id: "income", label: "Income" }, { id: "poverty", label: "Poverty" },
    ...(QCEW_TYPES.includes(app.selected?.type ?? "") ? [{ id: "business", label: "Business" }] : []),
  ]);
  let sub = $state("jobs");
</script>

<div class="tab">
  <SubTabs items={SUBS} bind:active={sub} />
  {#if sub === "industries"}<Jobs sub="industries" />
  {:else if sub === "workforce"}<Education />
  {:else if sub === "income"}<Income sub="income" />
  {:else if sub === "poverty"}<Income sub="poverty" />
  {:else if sub === "business"}<Jobs sub="economy" />
  {:else}<Jobs sub="jobs" />{/if}
</div>
