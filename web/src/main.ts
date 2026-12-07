import "@fontsource-variable/overpass";
import { mount } from "svelte";
import App from "./App.svelte";
import "./app.css";
import { installHints } from "./lib/hints";

// A page opened before a deploy still names the old code files, which the deploy removed, so loading a part fetched on demand (the
// PDF report, the flow map, the tour) fails with "Failed to fetch dynamically imported module". Reload once to get the current files;
// the address keeps the area and tab. The stamp stops a loop if the file is missing for another reason.
window.addEventListener("vite:preloadError", (event) => {
  const KEY = "wfrc-profiles-reloaded";
  let last = 0;
  try { last = Number(sessionStorage.getItem(KEY) ?? 0); } catch { /* ignore */ }
  if (Date.now() - last < 60_000) return; // reloaded a moment ago and it still fails: let the error show
  event.preventDefault();
  try { sessionStorage.setItem(KEY, String(Date.now())); } catch { /* ignore */ }
  location.reload();
});

mount(App, { target: document.getElementById("app")! });
document.getElementById("boot")?.remove(); // the static first frame in index.html; the loading screen now draws the same layout
installHints();
