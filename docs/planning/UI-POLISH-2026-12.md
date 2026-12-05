# Redesign: same layout, a look of its own

December 2026, branch `dev`. Prototype: https://claude.ai/artifact/VtvGVghk7s1xc3Xx8Jtw7w (private until shared). It is built from `prototype/ui-polish/` with real data for Layton compared with Kaysville. Open **Read the proposal** in the prototype for before-and-after sliders on Overview, Homes, Income and the phone.

This replaces the first polish proposal (P1–P16), which stayed too close to today's card kit.

*Built (December 2026), with all three passes in one change on `dev`:*
- **Done.** Frame, sheet and Overpass; labelled rail with a phone bottom bar; area plate with contour rings (traced from each area's real boundary with `lib/plate.ts`), compare pill and year timeline with Play. Figures on the plate with margin, change since the non-overlapping period and peer strip (clicking opens Across the region); chips only for non-published figures and large margins. One panel header with a ⋯ menu (table, Across the region, PNG, SVG, CSV, tables and formula). One source line with the table IDs, plus About this chart. Dot plots and toned 100% bars instead of coloured bars and donuts. Lines named at their ends, and growth drawn as a filled mass.
- **Layout change.** The page now scrolls: the plate sits above the sheet, and each tab's panels keep about one screen of height. The "fits one screen" test is replaced by a check on panel height.
- **Second round (December 2026).**
  - Panel headers: the title and ⋯ menu on one line, with every switch on its own row underneath, left-aligned.
  - Charts start at the top of their panel instead of floating in the middle.
  - The subtitle names the county (for a city or town) or the counties an area is made of, and no longer repeats "WFRC".
  - Each figure carries its method chip in its top-right corner (a shared "All figures here" line was tried and dropped).
  - ACS trend charts draw the county and the region (the state, for the region) as thin sage reference lines named at their ends; counts get none.
  - The loading screen is redone in the same look.
- **PDF report (December 2026).** Set in Overpass with the app's colours: the basin band at the head of each page, figures without boxes and with the change since the non-overlapping period, panels divided by rules, dot plots and toned 100% bars instead of rainbow bars and donuts, and sage reference lines on the trends. The cover is the area plate. The reader chooses the sections and their order, starting from a preset; the default is a two-page brief (cover with nine key figures across the topics, then At a glance), following the Impact Framework's call for concise, customizable community briefs.
- **Header (December 2026), from the prototype at `prototype/header/`.** Overview keeps the full plate, now in two columns: the name, compared area and year on the left, and the boundary with its contour rings on the right in its own space (fitted whole, fading at the edge, the compared area named in brine), so it never meets the year. Every other tab has a compact bar (a small map of Utah marking the area, the name, the compared area and the year) held at the top of the window; on Overview the same bar slides in once the plate scrolls away. The name, mark and year glide between the two with a view transition. "/" opens the area search. Help, theme and GitHub stay at the top right (moving them into the rail was tried and dropped).

## One-page summary

**The ask.** Keep the layout everyone likes: the rail, the area, a row of key figures and two columns of panels. Give the app a look that is modern, finished and recognisably WFRC's.

**What is wrong today.** The layout works. The look comes from a template:
- every chart sits in the same white box on grey;
- two unrelated typefaces appear in many sizes;
- a placeholder square stands where the area should be;
- six key-figure boxes all carry the same weight;
- bar charts use a rainbow and nested donuts;
- panel headers carry up to five control groups;
- on a phone, the first screen breaks.

**What we propose.** Nine changes, none of which moves a panel:
1. **One frame, one sheet.** The top bar, the labelled rail and the area plate become one deep basin-coloured frame (`#10313f`). The data sits on one white sheet, divided by space and fine rules instead of boxes.
2. **Overpass for every word.** Overpass is the open typeface descended from US highway signage, which suits a transportation council. Heavy weight is for names and figures; regular is for text. Four sizes.
3. **The area as a plate.** The name is large. The area's own boundary sits behind it, with contour rings 450 m apart. The compared area is outlined in brine. The year becomes a timeline with play, on its own row above the figures it controls.
4. **Figures that show change and position.** Each figure shows the value and its margin, then the change since the last non-overlapping 5-year estimate. Under that is a strip with every WFRC city and town as a tick, the area as a white dot and the compared area as a ring. Clicking the strip opens "Across the region". A chip appears only when a figure needs a warning.
5. **One colour for each area.** Lake blue (`#1e5b8a`) is the selected area. Brine red (`#c2453d`, the Great Salt Lake's north arm) is the compared area. Sage is every other area and the reference lines. Nothing else carries colour.
6. **Charts in their true form:**
   - dot plots for categories (type of building, income brackets), with the selected area as a filled dot and the compared area as a ring on one axis;
   - one 100% bar per area for parts of a whole, replacing the donuts;
   - growth as a filled mass with the projection dashed;
   - every line named at its end.
7. **One panel header.** Each header has a title, a line naming the measure and period, one switch, and one ⋯ menu. The menu holds the table view, Across the region, PNG, SVG and CSV downloads, and Tables and formula.
8. **A short source line.** Each panel has one line with the period and table IDs (for example "ACS 5-year estimates 2020–2024, B25024"), a Tables and formula link, and the method notes under **About this chart**.
9. **A phone layout.** A bottom bar of five topics plus More, the plate with two figures across, and one column of panels.

**Decisions needed.** Eight, in section 3, each with a recommendation.

**Effort.** Three passes, each shippable alone (section 4).

## 1. Identity

*In short: a basin frame around a white sheet, Overpass, and five colours with one job each.*

| Token | Value | Job |
|---|---|---|
| Basin | `#10313f` (dark theme `#08161c`) | The frame: top bar, rail, area plate |
| Sheet | `#ffffff` (dark theme `#132229`) | The data |
| Lake | `#1e5b8a` (dark theme `#8ec5ea`) | The selected area |
| Brine | `#c2453d` (dark theme `#f08b7e`; on the frame `#ff9a8c`) | The compared area |
| Sage | `#a4aea7` (dark theme `#5d6c68`) | Every other area; reference lines |
| Type | Overpass 400, 600, 700, 800 | Text at 15 px; labels at 13–14 px; panel titles at 24 px; the area name at 44–72 px |

Lake and brine differ in lightness as well as hue, so they stay apart for readers with red-green colour blindness and in greyscale print.

## 2. What changes, screen by screen

*In short: the plate carries identity and the headline; the sheet carries the evidence.*

| Part | Today | Proposed |
|---|---|---|
| Top bar | Four outlined buttons plus GitHub | Logo and name, search, a filled **Report** button, a **Help** menu (tour, documentation, sources), and icons for theme and GitHub |
| Rail | Ten icons with no words | Ten icons, each with a label, on the frame |
| Area | Placeholder square, small name, year dropdown at the far right | Large name, kind and county, compare pill, contour plate of the area's boundary with its county's cities, and a timeline with play |
| Key figures | Six boxes, each with a "Published" chip, sparkline, margin and compared value | On the plate: label, value, margin, change since the non-overlapping period, peer strip, compared value. Chips only for Estimate, Aggregate or Use with caution |
| Sub-tabs | Large filled pills | Underlined tabs at the top of the sheet |
| Panels | White boxes with shadows | No boxes. Two columns divided by a rule; panels stacked with rules between them |
| Panel header | Up to five control groups in three styles | Title, subtitle, one segmented switch, one ⋯ menu |
| Categories | Paired bars, one colour per category | Dot plots on one axis; a Number view for counts |
| Composition | Nested donuts | One 100% bar per area, in tones of the area's colour, labelled on the bar |
| Trends | Legend above the lines | Lines named at their ends; the 90% margin as a band; Davis County and the region as sage reference lines |
| Wasatch Choice progress | Table with sparklines that collide on a phone | The same rows with each measure's own trend, the 2024 and 2050 values, and the compared area in brine under each value |
| Sources | Two to four grey lines under every chart | One source line with table IDs, plus About this chart |
| Phone | The top bar overlaps itself; figures overflow | Bottom bar, stacked plate, two figures across, one column |

Every figure keeps its table ID and formula, under our sourcing rule. Change is measured between 5-year periods that do not overlap (2015–2019 to 2020–2024), following Census Bureau guidance.

## 3. Decisions

| # | Decision | Options | Recommendation |
|---|---|---|---|
| D1 | Frame and sheet look | (a) adopt; (b) keep today's boxes on grey | **(a)**: this is the change that makes the app look designed |
| D2 | Typeface | (a) Overpass; (b) keep Bricolage Grotesque with Instrument Sans | **(a)**: one family, tied to the subject, free (SIL Open Font License) |
| D3 | Compared-area colour | (a) brine red; (b) keep today's orange | **(a)**: stronger contrast with lake blue, and both come from the region |
| D4 | Key figures | (a) on the plate with change and peer strip; (b) keep today's boxes with sparklines | **(a)**: the trend lives in the panels |
| D5 | Category charts | (a) dot plots; (b) paired bars | **(a)**, with a Number view |
| D6 | Donuts | (a) replace with one bar per area; (b) keep as a view | **(a)** |
| D7 | Panel tools | (a) one ⋯ menu; (b) separate buttons | **(a)** |
| D8 | Order of work | (a) three passes; (b) one release | **(a)** |

## 4. Plan and checklist

### Pass 1: the frame (changes 1, 2, 3, 5)

- [ ] Tokens in `app.css`: basin, sheet, lake, brine, sage; Overpass self-hosted. *Done when* no other colour or typeface appears in `app.css` outside the age pyramid and the centers map.
- [ ] Top bar, labelled rail and sheet. *Done when* every tab renders inside the frame at 1440, 1024 and 390 px, in light and dark.
- [ ] Area plate. *Done when* the outline and rings draw for every area type (city, county, tract, center, region), the compared area is outlined, and the timeline steps, plays and responds to the arrow keys.

### Pass 2: figures and panels (changes 4, 7, 8)

- [ ] Figures with change and peer strip. *Done when* every figure shows the change between non-overlapping periods and its strip opens "Across the region".
- [ ] One panel header and its ⋯ menu, with the existing PNG, SVG and CSV exports moved into it. *Done when* no panel header holds more than a title, a line, one switch and the menu.
- [ ] Source line and About this chart. *Done when* every panel names its table IDs in one line.

### Pass 3: charts and phone (changes 6, 9)

- [ ] Dot plots, one bar per area, growth masses and end labels. *Done when* no chart colours categories and no nested donut remains.
- [ ] Exports redrawn in the new look. *Done when* the PNG and SVG of every panel match the screen.
- [ ] Phone layout. *Done when* every tab reads without overlaps at 390 × 844 in both themes.

Each pass ends with screenshots of every tab (`prototype/ui-polish/check.cjs` adapted to the app), the end-to-end tests, and a note in this file.

## How the prototype is built

- `extract.py` writes `data.json` from the repo's parquet files and boundaries. It includes ACS 2010–2024 for Layton, Kaysville, Davis County, the region and 78 peers; WFRC projections and progress measures; and the contour rings.
- `build.py` inlines the data, the logos and the `ba/*.jpg` screenshots into `index.html`.
- `before.cjs` captures today's app from the dev server. `check.cjs` captures the prototype and writes `ba/after-*.jpg`.

Built: Overview, Homes (first sub-tab) and Income (first sub-tab). The downloads are shown in the menus but turned off.
