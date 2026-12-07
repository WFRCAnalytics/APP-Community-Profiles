<script lang="ts">
  import CardSwitch from "../components/CardSwitch.svelte";
  const B25044 = (...n: number[]) => n.map((i) => `B25044_${String(i).padStart(3, "0")}`);
  import ChartCard from "../components/ChartCard.svelte";
  import GrowthCard from "../components/GrowthCard.svelte";
  import ShareCard from "../components/ShareCard.svelte";
  import Tiles from "../components/Tiles.svelte";
  import TrendCard from "../components/TrendCard.svelte";
  import { app } from "../lib/app.svelte";
  import { stacked } from "../lib/charts";
  import { fmtPct, fmtPctTick } from "../lib/format";
  import { SPECS, vehicles } from "../lib/specs";

  // A content page: the parent tab owns the sub-tab strip and passes the page to show as `sub`.
  let { sub }: { sub: string } = $props();
  const pct0 = fmtPctTick;
  const pct1 = (d: number | null | undefined) => fmtPct(d, 1);
  async function loadVehicles() {
    const result = await vehicles(app.db!, app.refs, app.v);
    return { labels: result.labels, parts: app.refs.map((r) => ({ label: r.label, rows: result.rows[r.id] ?? [] })) };
  }
</script>

<div class="tab">
  {#if sub === "types"}
    <Tiles wc={["hh"]} ids={["households", "avg_hh_size", "living_alone", "married", "renters"]} />
  {:else}
    <Tiles ids={["households", "no_vehicle", "fewer_vehicles", "no_internet"]} />
  {/if}
  {#if sub === "types"}
    <!-- The tall slot holds the trends, which use its height; the donut and the 100% bar sit in the half slots. -->
    <div class="g lead">
      <CardSwitch items={[{ id: "households", label: "Households" }, { id: "avg_hh_size", label: "Household size" }, { id: "living_alone", label: "One-person" }]}>
        {#snippet children(k)}
          {#if k === "households"}<GrowthCard measure="hh" title="Households to 2050" />
          {:else if k === "avg_hh_size"}<TrendCard title="Average household size" id="avg_hh_size" />
          {:else}<TrendCard title="One-person households" id="living_alone" />{/if}
        {/snippet}
      </CardSwitch>
      <CardSwitch items={[{ id: "types", label: "Types" }, { id: "detail", label: "In more detail" }]}>
        {#snippet children(k)}
          {#if k === "types"}<ShareCard title="Household types" spec={SPECS.householdType} note="Published from 2019; earlier years used a different table layout." />
          {:else}<ShareCard title="Households in more detail" spec={SPECS.householdDetail} note="Published from 2019; earlier years used a different table layout." />{/if}
        {/snippet}
      </CardSwitch>
      <ShareCard title="Own or rent" spec={SPECS.tenure} counts="households" />
    </div>
  {:else}
    <div class="g lead">
      <ChartCard
        title="Vehicles available"
        source={{ title: "Vehicles available", kind: "acs", parts: [{ label: "Owner-occupied, by vehicles", num: B25044(3, 4, 5, 6, 7, 8), den: B25044(1) }, { label: "Renter-occupied, by vehicles", num: B25044(10, 11, 12, 13, 14, 15), den: B25044(1) }], formula: "Each bar segment is the households of one tenure with that many vehicles, divided by all households." }}
        note="Share of all households, by tenure. Source: {app.acs}."
        load={loadVehicles}
        isEmpty={(d) => d.parts.every((p) => !p.rows.length)}
        draw={(d, width, height, pal) => {
          const wrap = document.createElement("div");
          const live = d.parts.filter((x) => x.rows.length);
          for (const p of live) {
            if (live.length > 1) { const h = document.createElement("div"); h.style.cssText = "font-weight:600;font-size:0.82rem;margin:6px 0 2px"; h.textContent = p.label; wrap.append(h); }
            wrap.append(stacked({ rows: p.rows, order: d.labels, seriesOrder: ["Owner-occupied", "Renter-occupied"], pal, colors: [pal.c3, pal.c4], format: pct1, tickFormat: pct0, width, height: Math.floor(height / live.length) - 8 }));
          }
          return wrap;
        }}
        table={(d) => ({
          columns: [{ key: "area", label: "Area" }, { key: "category", label: "Vehicles" }, { key: "owner", label: "Owner-occupied", align: "right" }, { key: "renter", label: "Renter-occupied", align: "right" }],
          rows: d.parts.flatMap((p) => d.labels.map((category) => ({
            area: p.label, category,
            owner: pct1(p.rows.find((r) => r.category === category && r.series === "Owner-occupied")?.value),
            renter: pct1(p.rows.find((r) => r.category === category && r.series === "Renter-occupied")?.value),
          }))),
        })}
      />
      <CardSwitch items={[{ id: "access", label: "Access" }, { id: "type", label: "Subscription type" }]}>
        {#snippet children(k)}
          {#if k === "access"}<ShareCard title="Internet access" spec={SPECS.internet} note="Published from 2017." />
          {:else}<ShareCard title="Type of internet subscription" spec={SPECS.internetType} note="Published from 2017." />{/if}
        {/snippet}
      </CardSwitch>
      <CardSwitch items={[{ id: "veh", label: "No vehicle" }, { id: "fewer", label: "Fewer than workers" }, { id: "net", label: "No internet" }]}>
        {#snippet children(k)}
          {#if k === "veh"}<TrendCard title="Households with no vehicle" id="no_vehicle" />
          {:else if k === "fewer"}<TrendCard title="Households with fewer vehicles than workers" id="fewer_vehicles" />
          {:else}<TrendCard title="Households with no internet access" id="no_internet" />{/if}
        {/snippet}
      </CardSwitch>
    </div>
  {/if}
</div>
