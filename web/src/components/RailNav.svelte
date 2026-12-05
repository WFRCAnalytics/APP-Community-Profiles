<script lang="ts">
  // The topics, down the left of the frame: an icon with a short label under it. On a phone the rail is a bottom bar of the first four
  // topics and More, which opens the rest.
  import { TABS, app } from "../lib/app.svelte";
  import Icon from "./Icon.svelte";

  const SHORT: Record<string, string> = { income: "Income", jobs: "Jobs" };
  let more = $state(false);
  let box: HTMLElement | undefined = $state();

  function key(e: KeyboardEvent) {
    const i = TABS.findIndex((t) => t.id === app.tab);
    const next = e.key === "ArrowDown" || e.key === "ArrowRight" ? i + 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? TABS.length - 1 : -1;
    if (next < 0) return;
    e.preventDefault();
    app.go(TABS[(next + TABS.length) % TABS.length].id);
    document.getElementById(`tab-${app.tab}`)?.focus();
  }
  const go = (id: string) => { more = false; app.go(id); scrollTo({ top: 0 }); };
  const later = TABS.slice(4);
</script>

<svelte:window onpointerdown={(e) => { if (more && box && !box.contains(e.target as Node)) more = false; }} />

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<nav class="rail short" data-tour="rail" aria-label="Sections" onkeydown={key} bind:this={box}>
  <div role="tablist" aria-orientation="vertical" style="display:contents">
    {#each TABS as t, i}
      <button class:later={i >= 4} role="tab" id="tab-{t.id}" aria-label={t.label} aria-selected={app.tab === t.id} aria-current={app.tab === t.id ? "page" : undefined} tabindex={app.tab === t.id ? 0 : -1} onclick={() => go(t.id)}>
        <Icon name={t.icon} size={20} /><span aria-hidden="true">{SHORT[t.id] ?? t.label}</span>
      </button>
    {/each}
  </div>
  <button class="more" class:on={later.some((t) => t.id === app.tab)} aria-haspopup="menu" aria-expanded={more} onclick={() => (more = !more)}><Icon name="more" size={20} /><span>More</span></button>
  {#if more}
    <div class="more-menu" role="menu">
      {#each later as t}<button role="menuitem" aria-current={app.tab === t.id ? "page" : undefined} onclick={() => go(t.id)}><Icon name={t.icon} size={18} />{t.label}</button>{/each}
    </div>
  {/if}
</nav>

<style>
  .more.on { background: var(--frame-3); color: var(--salt); }
  .more-menu { position: fixed; right: 8px; bottom: 76px; z-index: 50; min-width: 220px; background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 6px; box-shadow: var(--shadow); display: flex; flex-direction: column; }
  .rail .more-menu button { flex-direction: row; justify-content: flex-start; gap: 12px; min-height: 46px; padding: 0 12px; font-size: 15px; color: var(--text); border-radius: 9px; }
  .rail .more-menu button:hover, .rail .more-menu button[aria-current="page"] { background: var(--surface-2); color: var(--text); }
</style>
