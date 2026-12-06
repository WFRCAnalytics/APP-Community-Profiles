<script lang="ts">
  // Getting around: how residents travel to work, where they go (the commute flow map), and the cars and internet households have.
  import SubTabs from "../components/SubTabs.svelte";
  import { subsFor } from "../lib/pages";
  import Commute from "../topics/Commute.svelte";
  import Households from "../topics/Households.svelte";

  const SUBS = subsFor("around");
  let sub = $state("travel");
</script>

<div class="tab">
  <SubTabs items={SUBS} bind:active={sub} />
  {#if sub === "flows"}<Commute sub="flows" />
  {:else if sub === "cars"}<Households sub="cars" />
  {:else}<Commute sub="travel" />{/if}
</div>
