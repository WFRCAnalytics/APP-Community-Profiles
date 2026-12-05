<script lang="ts" module>
  // Several related charts sharing one card: the card's header shows a small switch, and only the chosen chart is drawn. The chart
  // (any ChartCard-based card) reads the switch from context, so there is one card, never a card inside a card.
  import { getContext } from "svelte";
  export interface Switch { items: { id: string; label: string }[]; readonly active: string; set: (id: string) => void }
  export const SWITCH = Symbol("card-switch");
  export const cardSwitch = () => getContext<Switch | undefined>(SWITCH);
</script>

<script lang="ts">
  import { setContext, type Snippet } from "svelte";
  import { layer } from "../lib/layer.svelte";
  let { items, children }: { items: { id: string; label: string }[]; children: Snippet<[string]> } = $props();
  // svelte-ignore state_referenced_locally
  let active = $state(items[0].id);
  // A key figure leading to a chart behind this switch asks for it by id (see layer.goTo).
  $effect(() => { const w = layer.want; if (w && items.some((i) => i.id === w)) active = w; });
  setContext<Switch>(SWITCH, { get items() { return items; }, get active() { return active; }, set: (id) => (active = id) });
</script>

{@render children(active)}
