<script lang="ts">
  // People: who lives here. Age and households first (growth to 2050 sits in each), then diversity and language and health.
  import SubTabs from "../components/SubTabs.svelte";
  import Households from "../topics/Households.svelte";
  import People from "../topics/People.svelte";

  const SUBS = [{ id: "age", label: "Age" }, { id: "households", label: "Households" }, { id: "diversity", label: "Diversity" }, { id: "language", label: "Language and health" }];
  let sub = $state("age");
</script>

<div class="tab">
  <SubTabs items={SUBS} bind:active={sub} />
  {#if sub === "households"}<Households sub="types" />
  {:else if sub === "diversity"}<People sub="race" />
  {:else if sub === "language"}<People sub="language" />
  {:else}<People sub="age" />{/if}
</div>
