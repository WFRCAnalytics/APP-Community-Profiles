import "@fontsource-variable/overpass";
import { mount } from "svelte";
import App from "./App.svelte";
import "./app.css";
import { installHints } from "./lib/hints";

mount(App, { target: document.getElementById("app")! });
document.getElementById("boot")?.remove(); // the static first frame in index.html; the loading screen now draws the same layout
installHints();
