<script lang="ts">
  import CardSwitch from "../components/CardSwitch.svelte";
  import EconomyCard from "../components/EconomyCard.svelte";
  import GrowthCard from "../components/GrowthCard.svelte";
  import LodesCard from "../components/LodesCard.svelte";
  import QcewCard from "../components/QcewCard.svelte";
  import BeaCard from "../components/BeaCard.svelte";
  import SeriesCard from "../components/SeriesCard.svelte";
  import ShareCard from "../components/ShareCard.svelte";
  import Tiles from "../components/Tiles.svelte";
  import TrendCard from "../components/TrendCard.svelte";
  import { SPECS } from "../lib/specs";

  import { app } from "../lib/app.svelte";
  import { QCEW_TYPES } from "../lib/pages";

  // A content page: the parent tab owns the sub-tab strip and passes the page to show as `sub`.
  let { sub }: { sub: string } = $props();
  // Pages: "jobs", "industries", and "economy" (the QCEW page, offered by the Economy tab only where QCEW covers the area).
</script>

<div class="tab">
  <Tiles wc={["jobs_auto", "jobs_transit"]} ids={["unemployment", "labor_force"]} jobs workers={false} />
  {#if sub === "jobs"}
    <div class="g lead">
      <CardSwitch items={[{ id: "jobs", label: "Jobs located here" }, { id: "proj", label: "Projected jobs" }, { id: "workers", label: "Workers who live here" }]}>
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
  {:else if sub === "economy"}
    <!-- The ACS measures exist only for counties and the state; the region and the RPO get the QCEW chart alone. -->
    {@const acs = app.selected?.type === "county" || app.selected?.type === "state"}
    <div class={acs ? "g lead" : "g"} style={acs ? "" : "grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr)"}>
      <CardSwitch items={[{ id: "employment", label: "Jobs" }, { id: "estabs", label: "Establishments" }, { id: "avg_annual_pay", label: "Average pay" }]}>
        {#snippet children(k)}
          {#if k === "employment"}<EconomyCard measure="employment" title="Jobs covered by unemployment insurance" />
          {:else if k === "estabs"}<EconomyCard measure="estabs" title="Establishments" />
          {:else}<EconomyCard measure="avg_annual_pay" title="Average annual pay" />{/if}
        {/snippet}
      </CardSwitch>
      {#if acs}
      <CardSwitch items={[{ id: "lfpr", label: "Participation, 20 to 64" }, { id: "pt", label: "Part-time work" }]}>
        {#snippet children(k)}
          {#if k === "lfpr"}<EconomyCard measure="lfpr_2064" title="Labor force participation, ages 20 to 64" />
          {:else}<EconomyCard measure="parttime" title="Workers who usually work part time" />{/if}
        {/snippet}
      </CardSwitch>
      <EconomyCard measure="gini" title="Income inequality (Gini index)" />
      {/if}
    </div>
  {:else if !QCEW_TYPES.includes(app.selected?.type ?? "")}
    <!-- BEA and QCEW publish no industry data for cities and places: the two LODES and ACS industry charts side by side instead
         of next to two empty panels. -->
    <div class="g" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr)">
      <LodesCard id="c" initial="industry" pick={false} />
      <ShareCard title="Industry of employed residents" spec={SPECS.residentIndustry} sort note="Where residents work, wherever the job is." />
    </div>
  {:else}
    <div class="g lead">
      <CardSwitch items={[{ id: "here", label: "Jobs located here" }, { id: "res", label: "Employed residents" }]}>
        {#snippet children(k)}
          {#if k === "here"}<LodesCard id="c" initial="industry" pick={false} />
          {:else}<ShareCard title="Industry of employed residents" spec={SPECS.residentIndustry} sort note="Where residents work, wherever the job is." />{/if}
        {/snippet}
      </CardSwitch>
      <!-- Every job (BEA, the count the projections use) by default; the narrower count of jobs covered by unemployment insurance
           (QCEW, up to date) a switch away. -->
      <CardSwitch items={[{ id: "all", label: "All jobs" }, { id: "covered", label: "Covered by unemployment insurance" }]}>
        {#snippet children(k)}
          {#if k === "all"}<BeaCard />{:else}<QcewCard variable="employment" />{/if}
        {/snippet}
      </CardSwitch>
      <QcewCard variable="avg_annual_pay" />
    </div>
  {/if}
</div>
