<script lang="ts">
  import CardSwitch from "../components/CardSwitch.svelte";
  import GrowthCard from "../components/GrowthCard.svelte";
  import LanguagesCard from "../components/LanguagesCard.svelte";
  import PyramidCard from "../components/PyramidCard.svelte";
  import RateCard from "../components/RateCard.svelte";
  import SexSplit from "../components/SexSplit.svelte";
  import ShareCard from "../components/ShareCard.svelte";
  import SubTabs from "../components/SubTabs.svelte";
  import Tiles from "../components/Tiles.svelte";
  import TrendCard from "../components/TrendCard.svelte";
  import { SPECS } from "../lib/specs";

  const SUBS = [{ id: "age", label: "Age and sex" }, { id: "race", label: "Race, origin and moves" }, { id: "language", label: "Language and health" }];
  let sub = $state("age");
</script>

<div class="tab">
  <SubTabs items={SUBS} bind:active={sub} />
  {#if sub === "age"}
    <Tiles wc={["pop"]} ids={["pop", "median_age", "under18", "age65", "female"]} />
  {:else if sub === "race"}
    <Tiles ids={["hispanic", "nh_white", "race_asian", "foreign_born", "movers"]} />
  {:else}
    <Tiles ids={["disability", "uninsured", "veterans", "lep", "spanish_home"]} />
  {/if}
  {#if sub === "age"}
    <div class="g lead">
      <PyramidCard />
      <CardSwitch items={[{ id: "ages", label: "Age groups" }, { id: "sex", label: "Sex" }, { id: "marital", label: "Marital status" }]}>
        {#snippet children(k)}
          {#if k === "ages"}<ShareCard title="Age groups" spec={SPECS.ageBands} />
          {:else if k === "sex"}<SexSplit />
          {:else}<ShareCard title="Marital status (15 and over)" spec={SPECS.marital} />{/if}
        {/snippet}
      </CardSwitch>
      <CardSwitch items={[{ id: "growth", label: "Residents to 2050" }, { id: "age", label: "Median age" }]}>
        {#snippet children(k)}
          {#if k === "growth"}<GrowthCard measure="pop" title="Residents to 2050" />
          {:else}<TrendCard title="Median age" id="median_age" />{/if}
        {/snippet}
      </CardSwitch>
    </div>
  {:else if sub === "race"}
    <div class="g lead">
      <CardSwitch items={[{ id: "both", label: "Race and Hispanic origin" }, { id: "race", label: "Race" }, { id: "eth", label: "Hispanic origin" }]}>
        {#snippet children(k)}
          {#if k === "both"}<ShareCard title="Race and Hispanic origin" spec={SPECS.raceEthnicity} sort note="Hispanic or Latino people of any race are one group." />
          {:else if k === "race"}<ShareCard title="Race" spec={SPECS.race} sort />
          {:else}<ShareCard title="Hispanic or Latino origin" spec={SPECS.ethnicity} />{/if}
        {/snippet}
      </CardSwitch>
      <CardSwitch items={[{ id: "born", label: "Birthplace" }, { id: "moved", label: "A year ago" }]}>
        {#snippet children(k)}
          {#if k === "born"}<ShareCard title="Where people were born" spec={SPECS.nativity} />
          {:else}<ShareCard title="Where people lived a year ago" spec={SPECS.mobility} />{/if}
        {/snippet}
      </CardSwitch>
      <TrendCard title="Foreign-born residents" id="foreign_born" />
    </div>
  {:else}
    <div class="g lead">
      <LanguagesCard />
      <CardSwitch items={[{ id: "lang", label: "Language at home" }, { id: "eng", label: "English proficiency" }]}>
        {#snippet children(k)}
          {#if k === "lang"}<ShareCard title="Language spoken at home" spec={SPECS.language} note="People 5 and over." />
          {:else}<ShareCard title="English proficiency" spec={SPECS.english} note="People who speak a language other than English at home." />{/if}
        {/snippet}
      </CardSwitch>
      <CardSwitch items={[{ id: "dis", label: "Disability" }, { id: "ins", label: "Health insurance" }, { id: "vet", label: "Veterans" }]}>
        {#snippet children(k)}
          {#if k === "dis"}<RateCard title="Disability by age" spec="disabilityByAge" note="Share of each age group with a disability." />
          {:else if k === "ins"}<RateCard title="No health insurance by age" spec="uninsuredByAge" note="Share of each age group without coverage. The Census moved the age breaks in 2017 (6 to 17 became 6 to 18, and so on), so the three groups they touch are left out of the trend before then." />
          {:else}<RateCard title="Veterans by age" spec="veteransByAge" note="Share of civilians 18 and over who served." />{/if}
        {/snippet}
      </CardSwitch>
    </div>
  {/if}
</div>
