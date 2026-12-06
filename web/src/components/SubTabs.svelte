<script lang="ts">
  // The topic strip at the top of a tab, above its key figures. The chosen topic lives in the address (`sub`), so a view can be shared; an unknown
  // or empty value falls back to the first.
  import { app } from "../lib/app.svelte";

  // `shown` fixes the chosen topic (the loading screen, before the address has been read into the app).
  let { items, active = $bindable(), shown }: { items: { id: string; label: string; icon?: string }[]; active?: string; shown?: string } = $props();
  const current = $derived(shown ?? (items.some((i) => i.id === app.sub) ? app.sub : items[0].id));
  $effect(() => { active = current; });

  function key(e: KeyboardEvent) {
    const i = items.findIndex((t) => t.id === current);
    const next = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : -1;
    if (next < 0) return;
    e.preventDefault();
    app.sub = items[(next + items.length) % items.length].id;
    document.getElementById(`sub-${app.sub}`)?.focus();
  }
</script>

<!-- svelte-ignore a11y_interactive_supports_focus -->
<div class="subtabs" data-tour="subtabs" role="tablist" aria-label="Topics" tabindex="-1" onkeydown={key}>
  {#each items as t}
    <button role="tab" id="sub-{t.id}" aria-selected={current === t.id} tabindex={current === t.id ? 0 : -1} onclick={() => (app.sub = t.id)}>{t.label}</button>
  {/each}
</div>

<style>
  /* Underlined tabs at the top of the sheet: navigation, quieter than the panel titles. */
  .subtabs { display: flex; gap: 22px; overflow-x: auto; scrollbar-width: none; flex: none; padding: 0 28px; border-bottom: 1px solid var(--border); }
  button { border: 0; border-bottom: 3px solid transparent; margin-bottom: -1px; background: transparent; color: var(--muted); font: 600 16px/1 var(--f-body); padding: 13px 2px 11px; white-space: nowrap; cursor: pointer; transition: color 0.12s ease, border-color 0.12s ease; }
  button:hover { color: var(--text); }
  button[aria-selected="true"] { color: var(--text); border-bottom-color: var(--text); }
  button:focus-visible { outline: 2px solid var(--focus); outline-offset: -2px; border-radius: 4px; }
  @media (max-width: 1000px) { .subtabs { padding: 0 16px; gap: 18px; } }
  @media (prefers-reduced-motion: reduce) { button { transition: none; } }
</style>
