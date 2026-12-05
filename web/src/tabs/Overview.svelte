<script lang="ts">
  // The summary across topics: the key figures and the two longest trends. The map has its own tab (Map, last in the rail).
  import SeriesCard from "../components/SeriesCard.svelte";
  import Tiles from "../components/Tiles.svelte";
  import TrendCard from "../components/TrendCard.svelte";
</script>

<div class="tab">
  <Tiles ids={["pop", "households", "median_age", "median_income", "median_rent", "median_value"]} />
  <div class="g" style="grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr) minmax(0,1fr)">
    <SeriesCard kind="pop" title="Population over time" style="grid-row:1 / span 2" />
    <TrendCard title="Median household income over time" id="median_income" />
    <TrendCard title="Median home value over time" id="median_value" />
  </div>
</div>
