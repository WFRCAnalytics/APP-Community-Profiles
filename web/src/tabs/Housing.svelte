<script lang="ts">
  import CardSwitch from "../components/CardSwitch.svelte";
  import HuiCard from "../components/HuiCard.svelte";
  import RateCard from "../components/RateCard.svelte";
  import ShareCard from "../components/ShareCard.svelte";
  import SubTabs from "../components/SubTabs.svelte";
  import { subsFor } from "../lib/pages";
  import Tiles from "../components/Tiles.svelte";
  import TrendCard from "../components/TrendCard.svelte";
  import { app } from "../lib/app.svelte";
  import { SPECS, yearBuiltCategories } from "../lib/specs";

  const SUBS = subsFor("housing");
  let sub = $state("supply");

  async function builtSpec() {
    const categories = await yearBuiltCategories(app.db!, app.v);
    return { spec: { topic: "housing", den: ["B25034_001"], categories }, categories };
  }
</script>

<div class="tab">
  <SubTabs items={SUBS} bind:active={sub} />
  {#if sub === "supply"}
    <Tiles ids={["housing_units", "rental_vacancy", "owner_vacancy", "single_family", "multifamily", "crowded"]} />
  {:else if sub === "cost"}
    <Tiles wc={["h_cost", "t_cost"]} ids={["median_rent", "median_value", "median_income"]} />
  {:else}
    <Tiles wc={["ht_share"]} ids={["rent_burden", "severe_rent_burden", "owner_burden", "renters"]} />
  {/if}
  {#if sub === "supply"}
    <div class="g lead">
      <CardSwitch items={[{ id: "structure", label: "Type of building" }, { id: "built", label: "Year built" }]}>
        {#snippet children(k)}
          <!-- WFRC's housing inventory where it covers the area, the ACS otherwise. -->
          {#if k === "structure"}
            <HuiCard view="type">{#snippet fallback()}<ShareCard title="Units in structure" spec={SPECS.structure} counts="homes" />{/snippet}</HuiCard>
          {:else}
            <HuiCard view="decade">{#snippet fallback()}<ShareCard title="When homes were built" spec={builtSpec} counts="homes" upright note="Categories follow the Census definitions for this year." />{/snippet}</HuiCard>
          {/if}
        {/snippet}
      </CardSwitch>
      <CardSwitch items={[{ id: "occ", label: "Occupied and vacant" }, { id: "vac", label: "Why vacant" }, { id: "crowd", label: "People per room" }]}>
        {#snippet children(k)}
          {#if k === "occ"}<ShareCard title="Occupied and vacant" spec={SPECS.occupancy} counts="homes" />
          {:else if k === "vac"}<ShareCard title="Why homes are vacant" spec={SPECS.vacancyStatus} counts="vacant homes" note="Vacant units only." />
          {:else}<ShareCard title="People per room" spec={SPECS.crowding} note="Occupied homes; more than 1.0 is usually called crowded." />{/if}
        {/snippet}
      </CardSwitch>
      <TrendCard title="Housing units" id="housing_units" />
    </div>
  {:else if sub === "cost"}
    <div class="g lead">
      <CardSwitch items={[{ id: "rent", label: "Rent" }, { id: "value", label: "Home value" }]}>
        {#snippet children(k)}
          {#if k === "rent"}<ShareCard title="Monthly gross rent" spec={SPECS.rentBands} note="Renter households paying cash rent. Published from 2015, when the top rent bands were split." />
          {:else}<ShareCard title="Home value" spec={SPECS.valueBands} note="Owner-occupied homes, as the owner estimates it." />{/if}
        {/snippet}
      </CardSwitch>
      <CardSwitch items={[{ id: "rent", label: "Median rent" }, { id: "value", label: "Median home value" }]}>
        {#snippet children(k)}
          {#if k === "rent"}<TrendCard title="Median gross rent" id="median_rent" />
          {:else}<TrendCard title="Median home value" id="median_value" />{/if}
        {/snippet}
      </CardSwitch>
      <TrendCard title="Median household income" id="median_income" />
    </div>
  {:else}
    <div class="g lead">
      <!-- The trend takes the tall slot; the three-group chart and the bands fit the half slots. -->
      <CardSwitch items={[{ id: "rent", label: "Renters" }, { id: "severe", label: "Renters 50%+" }, { id: "own", label: "Owners" }]}>
        {#snippet children(k)}
          {#if k === "rent"}<TrendCard title="Renters paying 30 percent or more" id="rent_burden" />
          {:else if k === "severe"}<TrendCard title="Renters paying 50 percent or more" id="severe_rent_burden" />
          {:else}<TrendCard title="Owners paying 30 percent or more" id="owner_burden" />{/if}
        {/snippet}
      </CardSwitch>
      <CardSwitch items={[{ id: "tenure", label: "By tenure" }, { id: "income", label: "By income" }]}>
        {#snippet children(k)}
          {#if k === "tenure"}<RateCard title="Households paying 30 percent or more of income" spec="costBurden" note="Share of households in each group." />
          {:else}<RateCard title="Households paying 30 percent or more of income" spec="costBurdenByIncome" note="Owners and renters in each household income band; households with no income and renters paying no cash rent are left out. Published from 2010." />{/if}
        {/snippet}
      </CardSwitch>
      <CardSwitch items={[{ id: "rent", label: "Renters" }, { id: "own", label: "Owners" }]}>
        {#snippet children(k)}
          {#if k === "rent"}<ShareCard title="Renters by share of income paid" spec={SPECS.rentBurden} />
          {:else}<ShareCard title="Owners by share of income paid" spec={SPECS.ownerBurden} note="Owner costs include the mortgage, taxes, insurance and utilities." />{/if}
        {/snippet}
      </CardSwitch>
    </div>
  {/if}
</div>
