<script lang="ts">
  // Icons are Lucide (@lucide/svelte); this maps the names the app uses to them.
  import type { Component } from "svelte";
  import Download from "@lucide/svelte/icons/download";
  import GraduationCap from "@lucide/svelte/icons/graduation-cap";
  import House from "@lucide/svelte/icons/house";
  import CircleHelp from "@lucide/svelte/icons/circle-question-mark";
  import Info from "@lucide/svelte/icons/info";
  import LayoutDashboard from "@lucide/svelte/icons/layout-dashboard";
  import Maximize from "@lucide/svelte/icons/maximize-2";
  import Minimize from "@lucide/svelte/icons/minimize-2";
  import Monitor from "@lucide/svelte/icons/monitor";
  import Moon from "@lucide/svelte/icons/moon";
  import Pause from "@lucide/svelte/icons/pause";
  import Play from "@lucide/svelte/icons/play";
  import Plus from "@lucide/svelte/icons/plus";
  import Briefcase from "@lucide/svelte/icons/briefcase-business";
  import ChevronDown from "@lucide/svelte/icons/chevron-down";
  import Route from "@lucide/svelte/icons/route";
  import Search from "@lucide/svelte/icons/search";
  import Sliders from "@lucide/svelte/icons/sliders-horizontal";
  import Sun from "@lucide/svelte/icons/sun";
  import Table from "@lucide/svelte/icons/table";
  import Users from "@lucide/svelte/icons/users";
  import Wallet from "@lucide/svelte/icons/wallet";
  import Cake from "@lucide/svelte/icons/cake";
  import Globe from "@lucide/svelte/icons/globe";
  import Languages from "@lucide/svelte/icons/languages";
  import Accessibility from "@lucide/svelte/icons/accessibility";
  import Car from "@lucide/svelte/icons/car";
  import KeyRound from "@lucide/svelte/icons/key-round";
  import Percent from "@lucide/svelte/icons/percent";
  import School from "@lucide/svelte/icons/school";
  import BookOpen from "@lucide/svelte/icons/book-open";
  import Banknote from "@lucide/svelte/icons/banknote";
  import HandCoins from "@lucide/svelte/icons/hand-coins";
  import Factory from "@lucide/svelte/icons/factory";
  import UsersRound from "@lucide/svelte/icons/users-round";
  import Bus from "@lucide/svelte/icons/bus";
  import MapPin from "@lucide/svelte/icons/map-pin";
  import MapIcon from "@lucide/svelte/icons/map";
  import ChartScatter from "@lucide/svelte/icons/chart-scatter";
  import Wifi from "@lucide/svelte/icons/wifi";
  import TrendingUp from "@lucide/svelte/icons/trending-up";
  import ChartColumn from "@lucide/svelte/icons/chart-column";
  import ChartLine from "@lucide/svelte/icons/chart-line";
  import X from "@lucide/svelte/icons/x";
  import FileText from "@lucide/svelte/icons/file-text";
  import Ellipsis from "@lucide/svelte/icons/ellipsis";
  import Grid from "@lucide/svelte/icons/layout-grid";
  import HouseHeart from "@lucide/svelte/icons/house-heart";
  import ChevronUp from "@lucide/svelte/icons/chevron-up";
  import ArrowUpRight from "@lucide/svelte/icons/arrow-up-right";
  import ArrowLeft from "@lucide/svelte/icons/arrow-left";
  import BookOpenText from "@lucide/svelte/icons/book-open-text";

  let { name, size = 18 }: { name: string; size?: number } = $props();
  const ICONS: Record<string, Component<{ size?: number; "aria-hidden"?: boolean | "true" | "false"; style?: string }>> = {
    search: Search, sun: Sun, moon: Moon, monitor: Monitor, layout: LayoutDashboard, users: Users, house: House,
    wallet: Wallet, cap: GraduationCap, briefcase: Briefcase, route: Route, table: Table, play: Play, pause: Pause,
    "arrow-up-right": ArrowUpRight, "arrow-left": ArrowLeft, sources: BookOpenText, maximize: Maximize, minimize: Minimize, info: Info, help: CircleHelp, download: Download, chevron: ChevronDown, x: X, plus: Plus, "chart-bars": ChartColumn, "chart-line": ChartLine, trend: TrendingUp, sliders: Sliders,
    cake: Cake, globe: Globe, languages: Languages, accessibility: Accessibility, car: Car, key: KeyRound, percent: Percent, school: School, book: BookOpen, banknote: Banknote, coins: HandCoins, factory: Factory, people: UsersRound, bus: Bus, pin: MapPin, wifi: Wifi, map: MapIcon, scatter: ChartScatter, file: FileText, more: Ellipsis, grid: Grid,
    "home-users": HouseHeart, up: ChevronUp, down: ChevronDown,
  };
  const Glyph = $derived(ICONS[name] ?? Info);
  // Lucide dropped its brand icons, so GitHub is the outline mark Lucide used to ship, drawn in the same 24-pixel, 2-pixel-stroke style.
  const GITHUB = ["M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4", "M9 18c-4.51 2-5-2-7-2"];
</script>

{#if name === "github"}
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block;flex:none">
    {#each GITHUB as d}<path {d} />{/each}
  </svg>
{:else}
  <Glyph {size} aria-hidden="true" style="display:block;flex:none" />
{/if}
