<script lang="ts">
  import CardSwitch from "../components/CardSwitch.svelte";
  import ShareCard from "../components/ShareCard.svelte";
  import Tiles from "../components/Tiles.svelte";
  import TrendCard from "../components/TrendCard.svelte";
  import { SPECS } from "../lib/specs";
</script>

<div class="tab">
  <Tiles ids={["bachelors", "grad", "no_hs", "enrolled", "college"]} />
  <div class="g lead">
    <ShareCard title="Educational attainment (25 and over)" spec={SPECS.education} note="Published from 2012." />
    <ShareCard title="School enrollment (3 and over)" spec={SPECS.enrollment} />
    <CardSwitch items={[{ id: "bachelors", label: "Bachelor's or more" }, { id: "grad", label: "Graduate degree" }, { id: "no_hs", label: "No diploma" }, { id: "college", label: "In college" }]}>
      {#snippet children(k)}
        {#if k === "bachelors"}<TrendCard title="Adults with a bachelor's degree or more" id="bachelors" />
        {:else if k === "grad"}<TrendCard title="Adults with a graduate degree" id="grad" />
        {:else if k === "no_hs"}<TrendCard title="Adults without a high school diploma" id="no_hs" />
        {:else}<TrendCard title="People in college or graduate school" id="college" />{/if}
      {/snippet}
    </CardSwitch>
  </div>
</div>
