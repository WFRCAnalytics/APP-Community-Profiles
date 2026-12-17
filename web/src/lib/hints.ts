// One tooltip for the whole app: a method chip's explanation (`data-tip` on `.chip`) and every other hint (`data-hint`). A native
// `title` outside a chart (one a library sets, such as MapLibre's zoom buttons) is taken over the first time it is pointed at or
// focused, so no browser tooltip appears and every hint looks the same in both themes.
// It is drawn once, on its own layer at the top of the page and positioned next to the element, so no panel, plate or scroll area
// can clip it or cover it. It opens below the element, or above when there is no room, and stays inside the window. It follows the
// pointer after a short pause (like a native tooltip) and keyboard focus at once, and Esc, a click or a scroll closes it.
// Chart marks also carry `data-tip`, but inside an SVG; their charts have their own tooltip, so they are left alone here.

const SELECTOR = ".chip[data-tip], [data-hint], [title]";

export function installHints(): void {
  const box = document.createElement("div");
  box.className = "hint";
  box.id = "app-hint";
  box.setAttribute("role", "tooltip");
  // A manual popover: it opens in the browser's top layer, so it also shows above an open modal dialog (the report, the sources,
  // "Across the region").
  box.popover = "manual";
  document.body.append(box);

  let current: Element | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const textOf = (el: Element) => el.getAttribute("data-hint") ?? el.getAttribute("data-tip") ?? "";
  // A native title becomes a hint (and leaves an accessible name behind if the element had none).
  const adopt = (el: Element) => {
    const t = el.getAttribute("title");
    if (t == null || el.closest("svg")) return;
    if (t) el.setAttribute("data-hint", t);
    if (t && !el.hasAttribute("aria-label") && !el.textContent?.trim()) el.setAttribute("aria-label", t);
    el.removeAttribute("title");
  };
  const target = (n: EventTarget | null): Element | null => {
    let el = n instanceof Element ? n.closest(SELECTOR) : null;
    if (el?.hasAttribute("title")) { adopt(el); el = el.closest(SELECTOR); }
    return el && !el.closest("svg") && textOf(el) && el.getAttribute("aria-expanded") !== "true" ? el : null;
  };

  function place(el: Element) {
    const r = el.getBoundingClientRect(), gap = 8, edge = 8;
    const w = box.offsetWidth, h = box.offsetHeight;
    const below = r.bottom + gap + h <= innerHeight - edge || r.top - gap - h < edge;
    const top = below ? r.bottom + gap : r.top - gap - h;
    // Centered on the element, then kept inside the window.
    const left = Math.max(edge, Math.min(innerWidth - w - edge, r.left + r.width / 2 - w / 2));
    box.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
    // the pointer at the element's center, kept clear of the rounded corners
    box.style.setProperty("--nx", `${Math.round(Math.max(12, Math.min(w - 12, r.left + r.width / 2 - left)))}px`);
    box.dataset.side = below ? "below" : "above";
  }

  function show(el: Element) {
    current = el;
    box.textContent = textOf(el);
    box.classList.toggle("wide", textOf(el).length > 90);
    box.classList.remove("on");
    if (box.matches(":popover-open")) box.hidePopover();
    box.showPopover(); // re-opened each time, so it lands above a dialog opened since
    place(el);
    el.setAttribute("aria-describedby", box.id);
    requestAnimationFrame(() => box.classList.add("on"));
  }

  function hide() {
    clearTimeout(timer);
    if (current?.getAttribute("aria-describedby") === box.id) current.removeAttribute("aria-describedby");
    current = null;
    if (box.matches(":popover-open")) box.hidePopover();
    box.classList.remove("on");
  }

  document.addEventListener("pointerover", (e) => {
    const el = target(e.target);
    if (el === current) return;
    clearTimeout(timer);
    if (!el) { if (current) hide(); return; }
    timer = setTimeout(() => show(el), current ? 0 : 280);
  });
  document.addEventListener("focusin", (e) => {
    const el = target(e.target);
    if (el && el.matches(":focus-visible")) { clearTimeout(timer); show(el); } else if (current) hide();
  });
  document.addEventListener("focusout", () => hide());
  document.addEventListener("pointerdown", () => hide());
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && current) hide(); });
  addEventListener("scroll", () => current && hide(), { capture: true, passive: true });
  addEventListener("resize", () => current && hide());
}
