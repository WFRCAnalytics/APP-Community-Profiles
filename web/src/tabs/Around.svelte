<script lang="ts">
  // Getting around: how residents travel to work, where they go (the commute flow map), and the cars and internet households have.
  import SubTabs from "../components/SubTabs.svelte";
  import Commute from "../topics/Commute.svelte";
  import Households from "../topics/Households.svelte";

  const SUBS = [{ id: "travel", label: "How people travel" }, { id: "flows", label: "Where they go" }, { id: "cars", label: "Cars and internet" }];
  let sub = $state("travel");
</script>

<div class="tab">
  <SubTabs items={SUBS} bind:active={sub} />
  {#if sub === "flows"}<Commute sub="flows" />
  {:else if sub === "cars"}<Households sub="cars" />
  {:else}<Commute sub="travel" />{/if}
</div>
