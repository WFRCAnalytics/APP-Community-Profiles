<script lang="ts">
  import CardSwitch from "../components/CardSwitch.svelte";
  import GrowthCard from "../components/GrowthCard.svelte";
  import LodesCard from "../components/LodesCard.svelte";
  import QcewCard from "../components/QcewCard.svelte";
  import SeriesCard from "../components/SeriesCard.svelte";
  import ShareCard from "../components/ShareCard.svelte";
  import SubTabs from "../components/SubTabs.svelte";
  import Tiles from "../components/Tiles.svelte";
  import TrendCard from "../components/TrendCard.svelte";
  import { SPECS } from "../lib/specs";

  const SUBS = [{ id: "jobs", label: "Workforce" }, { id: "industries", label: "Industries" }];
  let sub = $state("jobs");
</script>

<div class="tab">
  <SubTabs items={SUBS} bind:active={sub} />
  <Tiles wc={["jobs_auto", "jobs_transit"]} ids={["unemployment", "labor_force"]} jobs />
  {#if sub === "jobs"}
    <div class="g lead">
      <CardSwitch items={[{ id: "jobs", label: "Jobs located here" }, { id: "proj", label: "Jobs to 2050" }, { id: "workers", label: "Workers who live here" }]}>
        {#snippet children(k)}
          {#if k === "jobs"}<SeriesCard kind="jobs" title="Jobs over time" />
          {:else if k === "proj"}<GrowthCard measure="jobs" title="Jobs to 2050" />
          {:else}<SeriesCard kind="workers" title="Workers who live here over time" />{/if}
        {/snippet}
      </CardSwitch>
      <LodesCard id="a" initial="age" />
      <CardSwitch items={[{ id: "status", label: "Employment status" }, { id: "unemp", label: "Unemployment rate" }]}>
        {#snippet children(k)}
          {#if k === "status"}<ShareCard title="Employment status (16 and over)" spec={SPECS.employment} note="Published from 2011." />
          {:else}<TrendCard title="Unemployment rate" id="unemployment" />{/if}
        {/snippet}
      </CardSwitch>
    </div>
  {:else}
    <div class="g lead">
      <CardSwitch items={[{ id: "here", label: "Jobs located here" }, { id: "res", label: "Employed residents" }]}>
        {#snippet children(k)}
          {#if k === "here"}<LodesCard id="c" initial="industry" pick={false} />
          {:else}<ShareCard title="Industry of employed residents" spec={SPECS.residentIndustry} sort note="Where residents work, wherever the job is." />{/if}
        {/snippet}
      </CardSwitch>
      <QcewCard variable="employment" />
      <QcewCard variable="avg_annual_pay" />
    </div>
  {/if}
</div>
