import "@fontsource-variable/overpass";
import { mount } from "svelte";
import App from "./App.svelte";
import "./app.css";
import { installHints } from "./lib/hints";

mount(App, { target: document.getElementById("app")! });
installHints();
