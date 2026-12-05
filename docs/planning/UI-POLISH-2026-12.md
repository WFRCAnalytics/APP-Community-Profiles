# UI polish: same layout, finished product

December 2026 · branch `dev` · prototype: https://claude.ai/artifact/VtvGVghk7s1xc3Xx8Jtw7w (private until shared), built from `prototype/ui-polish/` with real data for Layton and Kaysville

## One-page summary

**The ask.** Keep the layout everyone likes (the rail, the area bar, a row of key figures, two columns of panels) and make the app feel modern, finished and easier to read.

**What is wrong today.** Nothing is broken in the layout. The roughness is in the details, found by auditing every tab at 1440 × 900, in both themes, and at phone width (390 px):

- Too many controls compete with the data. A panel header can carry five control groups (Share/Number, Donut/Bars/100%, chart/trend icons, Table, Download), and the app uses three different pill styles for three kinds of switch.
- Colour does two jobs. Most charts use navy for the selected area and orange for the compared one, but the bar charts give every *category* its own colour (a rainbow on income bands and building sizes), and the nested donuts are hard to compare.
- Every key figure carries a "Published" chip, so the chips that matter (Estimate, Aggregate, use with caution) do not stand out. Long labels are cut off ("Jobs reachable by tran…").
- The area bar shows a placeholder square instead of the area's outline; the year control sits alone at the far right.
- The rail is icons only: ten icons with no words.
- On a phone the top bar overlaps itself, the key-figure sparklines overflow their tiles, and the Wasatch Choice table runs its sparklines into its labels.

**What we propose.** Sixteen changes in five groups, organized by what the reader is doing: find their way, read the headline, read a chart, use it on a phone, and the finish that ties it together. None moves a panel. Each is marked with its number in the prototype ("Show changes").

**Decisions needed.** Eight, listed in section 6 with a recommendation each. The biggest are a labelled rail (D1), chips only for exceptions (D2), colour by area rather than by category (D4) and dropping the nested donuts (D5).

**Effort.** Three passes, each shippable alone: (1) shell and controls, (2) key figures and panel headers, (3) chart forms and phone. Section 7 has the checklist.

## Sections

1. [Find your way](#1-find-your-way): navigation, the area bar, sub-tabs
2. [Read the headline](#2-read-the-headline): the key-figure tiles
3. [Read a chart](#3-read-a-chart): panel headers, colour, chart forms, sources
4. [Use it on a phone](#4-use-it-on-a-phone)
5. [The finish](#5-the-finish): type, spacing, motion, dark mode
6. [Decisions](#6-decisions)
7. [Plan and checklist](#7-plan-and-checklist)

## 1. Find your way

*In short: words on the rail, the area's real outline in the area bar, the year as a timeline, and lighter sub-tabs.*

| # | Today | Proposed | Why |
|---|---|---|---|
| P1 | Rail of ten icons; the topic shows only on hover | Icon with a short label under it (Overview, People, Households, Homes, Income, Education, Jobs, Commute, Indicators, Map) | Staff and the public should not have to learn icons; ten unlabelled icons is past what people remember |
| P2 | Four outlined buttons in the top bar (PDF report, Tour, Documentation, theme) plus GitHub | One filled **Report** button; a **Help** menu holding the tour and the documentation; theme and GitHub as small icons | One clear primary action; the rest out of the way |
| P3 | Area bar: a placeholder square, the name, the compare picker, and the year dropdown far right | The area's real outline inside its county (selected area navy, compared area orange), the name with its kind and county, the compare chip, and the year as a timeline from 2010 to 2024 with play | The outline answers "where is this?" at a glance; the year is a span of time, so a timeline shows what is available and where you are in it |
| P4 | Sub-tabs as large filled pills, heavier than the panel titles | Underlined tabs attached to the area bar | Sub-tabs are navigation, not content; they should not outweigh the panels |

## 2. Read the headline

*In short: calmer tiles that show the change and where the area sits, with chips only where a figure needs a warning.*

| # | Today | Proposed | Why |
|---|---|---|---|
| P5 | Each tile: label, value, margin, a "Published" chip, sparkline, compared row | Value with its margin beside it in small type; the change since the last non-overlapping ACS period (e.g. 2015–2019 to 2020–2024); the sparkline with the compared area as a second line; the compared value | Change is the most asked-for figure after the value itself; comparing 5-year periods that do not overlap is the Census Bureau's advice |
| P6 | Position among other cities only through a separate "Across the region" button | A thin strip under each figure: every WFRC city and town as a tick, the area as a dot, the compared area as a ring; click opens the full "Across the region" pop-up | Context without a click; the pop-up stays for detail |
| P7 | Labels cut off with "…" | Labels wrap to two lines | No hidden words |
| P8 | A chip on every tile | A chip only when the figure is not a published Census figure: **Estimate** (WFRC interpolated median), **Aggregate** (summed from parts), **Use with caution** (large margin) | Exceptions stand out only when they are exceptions |

## 3. Read a chart

*In short: one header pattern, one control style, colour that always means "which area", true chart forms, and a short source line that still names every table.*

| # | Today | Proposed | Why |
|---|---|---|---|
| P9 | Up to five control groups in a panel header | Title and a subtitle naming the measure, universe and period; one switch for what the panel shows; everything else (Table, Across the region, Download, Sources) in one **⋯** menu | The data comes first; the tools are one click away and always in the same place |
| P10 | Three pill styles: filled sub-tabs, outlined card switches, grey segmented toggles | Two: underlined tabs for navigation (P4), one segmented control for switching what a panel shows | One look per job |
| P11 | Bar charts colour each category (a rainbow); the compared area is a paler copy | Bars always in the area colours: navy for the selected area, orange for the compared one, side by side on each category | Colour means one thing everywhere: which area |
| P12 | Nested donuts for two-area composition (occupied and vacant, tenure, employment status) | One 100% stacked bar per area, segments labelled | Lengths on a shared baseline compare far better than arcs on two rings |
| P13 | Line charts with a legend above; some squashed (Residents to 2050) | Each line named at its end; lighter grid; charts fill their panel's height | No looking back and forth between legend and line |
| P14 | Two to four lines of grey method text under every chart | One source line that keeps the table IDs and period ("ACS 5-year 2020–2024 · B25024 · Tables and formula"); the method notes behind **About this chart** | Every figure still names its table (our sourcing rule); the notes stay one click away |

## 4. Use it on a phone

*In short: fix the overlaps and give the phone its own arrangement.*

| # | Today | Proposed | Why |
|---|---|---|---|
| P15 | Top bar overlaps itself; sparklines overflow the tiles; the Wasatch Choice table collides | Top bar: logo, search, menu. Rail becomes a bottom bar of five topics plus **More**. Tiles two across with the sparkline under the value. The Wasatch Choice rows stack (label, then values) | City staff and the public open links on phones; today the first screen is broken there |

## 5. The finish

*In short: a stricter type scale and spacing, borders rather than shadows, and motion only when the reader changes something.*

| # | Today | Proposed | Why |
|---|---|---|---|
| P16 | Many font sizes (0.68 to 1.35 rem), shadows on panels, values that jump when the year or area changes | Four text sizes; an 8-px spacing grid; panels with a fine border and no shadow; figures that count to their new value when the year or area changes (off for readers who ask for reduced motion) | A calmer, more consistent page; motion that answers the reader's own action |

The colour grammar, fonts (Bricolage Grotesque for headings, Instrument Sans for text) and the light and dark themes stay as they are.

## 6. Decisions

| # | Decision | Options | Recommendation |
|---|---|---|---|
| D1 | Rail | (a) icon and label; (b) icons only, as today; (c) tabs across the top | **(a)**: keeps the layout, adds the words; 84 px wide instead of 56 |
| D2 | Method chips on tiles | (a) only for exceptions; (b) on every tile, as today | **(a)**: the chip legend in the documentation still explains all four |
| D3 | Position strip on tiles | (a) add it; (b) leave position to the pop-up | **(a)**: it is the visual idea people liked in the atlas, at tile size |
| D4 | Bar colours | (a) by area; (b) by category, as today | **(a)**: one colour grammar for the whole app |
| D5 | Donuts | (a) replace with 100% stacked bars; (b) keep as one of three views | **(a)**: keep the Bars and 100% views only |
| D6 | Panel tools | (a) one ⋯ menu; (b) separate buttons, as today | **(a)** |
| D7 | Year control | (a) timeline with play in the area bar; (b) dropdown, as today | **(a)** |
| D8 | Order of work | (a) three passes as in section 7; (b) one release | **(a)**: each pass can be reviewed and shipped alone |

## 7. Plan and checklist

### Pass 1: shell and controls (P1, P2, P4, P7, P10, P14, P16)

- [ ] Labelled rail (P1). *Done when* every topic shows its name at 1024 px and up, and the rail is 84 px.
- [ ] Top bar regrouped (P2). *Done when* the bar holds Report, Help (tour, documentation), theme and GitHub, and nothing wraps at 1024 px.
- [ ] Underlined sub-tabs (P4) and the single segmented control (P10). *Done when* only two switch styles remain in `app.css`.
- [ ] Wrapping labels (P7). *Done when* no tile or panel title ends in "…" at 1280 px.
- [ ] Source lines and **About this chart** (P14). *Done when* every panel shows one source line with its table IDs and the method notes open from it.
- [ ] Type scale, spacing, borders (P16). *Done when* `app.css` uses four text sizes and no panel shadow.

### Pass 2: key figures and panel headers (P3, P5, P6, P8, P9)

- [ ] Area bar with outline and timeline (P3). *Done when* the outline draws for every area type and the timeline steps and plays through every year.
- [ ] Tiles with change, compared line and chips for exceptions (P5, P8). *Done when* each tile shows the change between non-overlapping periods and only non-published figures carry a chip.
- [ ] Position strips (P6). *Done when* each tile shows the peer strip used by the "Across the region" pop-up, and clicking it opens the pop-up.
- [ ] Panel header and ⋯ menu (P9). *Done when* no panel header has more than a title, a subtitle, one switch and the menu.

### Pass 3: chart forms and phone (P11, P12, P13, P15)

- [ ] Area-coloured bars (P11). *Done when* no chart colours categories, except the age pyramid (men and women) and the Wasatch Choice centers map.
- [ ] Stacked bars for composition (P12). *Done when* no nested donut remains.
- [ ] Direct line labels and full-height charts (P13). *Done when* no line chart has a separate legend and none is shorter than half its panel.
- [ ] Phone layout (P15). *Done when* every tab reads without overlaps at 390 × 844 in both themes, checked with the screenshot script.

Each pass ends with screenshots of every tab at 1440, 1024 and 390 px in light and dark, the end-to-end tests, and a note in this file.
