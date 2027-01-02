# Chennai Unfolded · One day on the Coromandel

## Audit

The checkout was clean on main. There was no AGENTS.md. Read README, ARCHITECTURE, ARTWORK and REVIEW before changing the guide. Preserve the guide's data, attributions, language and storage contracts, including every existing query parameter. Keep the six postcards and the four routes, even though the brief names four neighbourhoods.

The first review covered 18 states at 390 × 844 and 1440 × 900 in both languages. It included all nine views, a place, a populated collection, a shared day, transit directories, a district and a trail. Chromium recordings at both sizes show the energy disappearing when the coast scrolls out. Four uniformly sized postcards, a lighthouse selector and a second equal grid each start over. Small corner prints and repeated italic titles obscure the difference between finding a place, building a plan and reading current conditions. The map and photo credits need the space more than decoration does.

### Assets and decisions

- Keep the local Marina illustration, clean plate and inverse-depth master. The derived coast, planes, transparent boat and kite textures drive tide.frag. Keep the accessible poster and opt-in filmed coast on renderer failure. Keep synthetic surf, mute persistence and the existing audio gesture gate.
- Use the illustrated postcards for street-level movement. The Burma Bazaar, postcard and vignette masters stay in media/illustrations. The market, station, train and shore strips can occupy a whole spread. Name historical sources separately from illustration.
- Use the existing 192 × 72 Park Town relief and panorama, the aligned 1914 sheet and street vectors, the four sourced lights with separate High Court stories, and the Central then-and-now photographs. Preserve each credit and download path.
- Leave the Three.js landmark film, fallback clips, gallery and flyover engine on demand. Static modes need every destination with no dependency on GPU support.
- Keep Source Serif 4 for the large, upright headline, Inter for controls and Noto Sans Tamil for full Tamil words. Give Tamil a taller line box, no tracking and its own wrap points. Keep a minimum 12px label and 44px navigation targets.

## Wireframes and movement

| Spread | Wide composition | Narrow composition | Motion and fallback |
| --- | --- | --- | --- |
| Shore | Masthead over open sky · offset two-line title opposite the red sun · horizon controls | Title and actions above a close crop of the lighthouse and boat | Tide and light respond to travel. Still plate retains labels and links |
| Street | Long illustrated frontage, deep background, walk names at street level | First walk and a glimpse of the next, swipe and arrow controls | Foreground moves faster. Keyboard and native horizontal scroll remain independent |
| Noon | The 1914 print and aligned street layer share a frame beside district captions | Stack the comparison and controls | Direct comparison remains operable with keys |
| Four lights | Vertical years and rising beacon across from documentary image | Shorter scale with all four dates in reach | Active story follows ascent with direct selection |
| Park Town and flyovers | Moonlit city, departures and a single planning action | City over flight list | Depth settles at rest. Fly only on request |
| Directory and story | Photo-led index expands into full-width plate and reading column | Search first, stacked story with resident actions | Match the selected image across the change when supported |
| Map and history | Map to the edges, low selection sheet. Pinned strip above historical spread | Keep controls clear of bottom bar | Quick travel, direct year dragging and dissolving plates |
| Planning, conditions, keepsakes | Route drawn through stops, weather horizon, paper prints | Tool first, compact art beside or under it | Short reordering and feedback. Weather decoration requires a current model estimate |

The ink, vermilion and cream in tokens.css come from the existing coast. The morning paper warms before pale sea green at noon, apricot at sunset and deep blue at night. Scene light is independent of the reader's light or dark preference. Use native scrolling and an event-driven frame queue. No loading gate, extra animation library or new runtime dependency.

## Evidence

All evidence directories below are under the ignored test-results/coromandel directory. Node 26.15.0. Each full check covers ESLint, deterministic tests, asset hashes, the Vite build and production smoke. QA includes all 25 browser suites. For repeated local reviews QA_JOBS enables up to four isolated suite processes with a common failure result. The default remains serial. No assertions or browser engines were removed.

The cold page probe uses Chromium with service workers blocked, default connection, 2.5 seconds to settle and an 8.5 second linear scroll. Bytes are navigation and resource transferSize. This excludes the separate offline installation, which intentionally caches routes, maps, fonts and photos. FPS counts animation callbacks and is not a hardware display measurement. Lighthouse 13.9.1 (Apache-2.0, 94 MB local tool tree in .cache, zero shipped bytes) uses the production Node server and mobile simulation. The measurements are lab samples. A physical mid-range phone and independent screen reader review remain outside this environment.

| Run | Initial kB at 390 / 1440 | Scroll fps at 390 / 1440 | Tasks over 50 ms | Mobile Lighthouse performance / LCP / CLS |
| --- | --- | --- | --- | --- |
| Baseline | 777 / 1147 | 60.0 / 58.4 | 0 / 0 | 65 / 2.33 s / 0 |
| Final | 570 / 761 | 59.9 / 59.7 | 0 / 0 | 95 / 2.16 s / 0.00015 |

The first Lighthouse run overlapped browser QA and showed high startup blocking in the tide and entry bundles. Treat the score comparison as directional. Final measurements ran in isolation.

### Audit and phase 1

Baseline check passed 83 tests, 628 asset hashes and the HTTP test. The original serial QA stopped at craft.mjs on the paused dusk screenshot. The baseline, a focused retry and the first phase exposed an intermittent capture problem. A diagnostic pair (1/pre.png and 1/post.png) showed that the old locator captured the title at the viewport origin instead of the oversized canvas starting at x = −281. Four antialiased text pixels varied. A separate retry during a rebuild lost the local map chunk. A fresh server passed that test.

Added this log and src/styles/tokens.css, optional concurrency in tests/qa.mjs and corrected the canvas target in tests/craft.mjs. The comparison still requires exact bytes and now asserts the visible canvas dimensions. An isolated copy attempt lacked .env.example, so the actual check ran from the checkout and passed. First QA passed 24 suites, with only the dusk capture failing. The phase 1 stills and recordings confirm the new tokens alone do not change composition (777 / 1147 kB). Ink contrasts against cream, morning, noon and evening are 13.02, 12.20, 12.05 and 7.59 to one. Moonlight against midnight is 13.97. Use ink instead of vermilion for small type over apricot (vermilion measures 3.65).

The corrected capture still differed on the first retry. Five direct capture pairs and the next complete craft run passed (1/craft-3.log). Keep monitoring the exact-pixel assertion.

### Phase 2 · Dawn

Changed src/appearance.js, main.js, home/home.js, print.js, tide.js, tide.frag, styles/atlas.css and edition.css. Added home/day.js and shared/frames.js. The larger staggered title, wave motif and the sun's halo take their proportions from the print. The controls now sit under the water, freeing the boat on small screens. The shader offsets the sky plane with scroll. The wave moves independently as a transition into the next chapter. Prefer the 61 kB poster before the large animated desktop coast and keep the original poster in static mode.

The 2a film showed tight letter spacing, the film action on distant rooftops and a broken Tamil place name. Reopened tracking, lifted the actions and set the second Tamil word independently. The 2 and 2b captures show two clean lines and an unobstructed boat. The initial 760px contrast probe also exposed a title too close to the sticky header and insufficient dusk location contrast. Shortened the tablet artwork and darkened the dusk label. Measured 607 / 803 kB. A 320px low-power pass in both languages found zero overflow and no animated canvases.

Check passed. QA passed 23 suites and caught stars behind Tamil glyphs in both moon tests (2.21 at 920px). Moved the stars to the right of the type. Rebuilt with check and reran both moon suites successfully. Their minimum title contrast at 920px is now above 9.

### Phase 3 · A day across Chennai

Changed home/day.js, home.js, lights.js, postcards.js, tide.js, rooftops.js, main.js, history/time-map.js, cinema/cinema.js and both map renderers. Added home/street.js and journey.css and history/sheet.js. The same frame queue now drives application-owned rendering in all scenes. Kept Park Town at the end because the existing print contains a crescent moon and illuminated train windows. At noon the street drawing leads to the actual aligned maps. The etched block and passing bus are original decorative vectors. The four lights rise with vertical travel on tall wide screens. On short screens, in Tamil layouts with more text and on phones, dates remain directly selectable without trapping a long caption in a pinned viewport.

The 3a recording revealed a long blank stretch under the sticky light. Replaced parent padding with a real track inside the sticky containing block. A 390px jump landed 190px short when the map arrived. Extracting the shared sheet markup now reserves the real height while fetching the 1914 image and vector data only near the viewport. A direct probe reached the header edge at 60px on mobile and 81px on desktop. Every year was selected in sequence. Initial measurement before extracting the shell was 610 / 806 kB. No physical tilt sensor tested, the cover uses pointer depth.

Check passed. First QA passed 23 suites. Restored the 1977 phone preview and returned the tests/edition.mjs and tests/craft.mjs cameras to the relit artwork after the new jump, retaining all existing pixel assertions. A follow-up axe check found the shorter map labels omitted the visible number. Restored the number in both languages. Check, browser, edition and history then passed (3b).

### Phase 4 · Navigation

Changed shared/navigation.js, main.js, styles/styles.css and tests/refresh.mjs. Added styles/shell.css. The wordmark is the Home link, including for the sound navigation test. The four quick destinations mirror the phone bar and the full-screen menu includes eight chapters plus three transport directories. Use a native dialog with Escape, focus return, a large George Town illustration and the Chennai clock. A short rule and a 220 ms page turn preserve orientation without an intro sequence.

In 4review and 4, checked 11 menu links, focused first item, Escape return and no overflow at 320, 390, 920, 921, 980, 1080 and 1440 in both languages. Removed the initial italic font request. Transfer was 562 / 759 kB. The first video showed a brief empty page during a route import. Keep the outgoing view inert for up to 320 ms before showing the existing loading status, cancelling on navigation.

Check and all 25 QA suites passed. A follow-up check and the 4/turns recordings show navigation through the menu, directory, place and tools after retaining the outgoing sheet.

### Phase 5 · The photographic index

Changed catalog/discover.js, catalog/story.js, shared/ui.js and main.js. Added catalog/index.css and story.css. Give the most prominent plates seven columns in a twelve-column spread. Collapse to a single column without changing the order of search results. Pair the chosen image with the full-width story in a View Transition. Keep native dialog behaviour, an immediate fallback, a visitor details jump and sticky actions. Short landscape screens release the sticky actions to protect reading space. Give the narrative a small scroll-linked movement where supported.

Checked 5review at 320, 390 and 1440 in English and Tamil and both 5/turns videos. The initial narrow titles had different computed sizes so both now use 34px there. Reduced-motion checks found zero horizontal overflow on the index and on a shared place URL. Check and all 25 QA suites passed, including decoding all 194 gallery pairs, alternate images on network failure and the catalogue of bilingual stories.

### Phase 6 · Map and Time Travel

Changed map/explorer.css, map/map.js, map/local-map.js, history/history.js, main.js and tests/history.mjs. Added history/history.css. Protect the pin and attribution by keeping the place sheet on the lower left on wide screens and in its own bottom row on phones. Enlarge the photo, keep the collapse control, set ordinary map flights to at most 260 ms and use the longer shots only inside the guided flyover. The historic scale pins inside the eras section, leaving space for the map and captions afterwards. The strip moves under a finger on narrow screens. Wide screens use direct scrubbing over the dates. Decode each new plate beneath the old plate, then dissolve it. Leave the archival comparison and its controls mounted across selections.

Reviewed both 6/eras recordings and 390 and 1440 screenshots in both languages. The desktop drag landed on 2015 and the phone drag on 1977. A separate 320px touch test in English and Tamil reached 1955 with a 60px header, 60px timeline offset, 320px document width and the comparison still set to 100%. Added a drag, selected date and URL assertion alongside all eleven existing image checks. Initial home transfer was 563 / 760 kB.

Check and all 25 QA suites passed.

### Phase 7 · Personal guide

Changed planner/plan.js and plan.css, live/live.js and live.css, catalog/discover.js and index.css, main.js, tests/browser.mjs and features.mjs. The route thread joins numbered stops in itinerary order. The drawn line is schematic, with distance and travel modes still labelled separately. Before moving a stop, measure by place ID and translate the reordered rows from their previous positions for 230 ms. Leave shared previews and printing intact. Use the original train strip beside the empty plan. Saved, Visited and Recent use individual postal borders and vector cancellation lines, even after list mode in Discover.

Live uses the existing validated Open-Meteo model only. The sky's warmth comes from temperature, stroke opacity from humidity and solar position from the estimate's local time and sunrise/sunset pair. Do not infer current precipitation from daily probability. A stale estimate keeps its timestamp and loses the sky. Missing data shows the service status and retry option. The two weather assertions cover both a controlled fixture and a missing service. No new data source.

Reviewed 7 screenshots, both guide videos and the controlled weather fixture. Measured 564 / 760 kB initial Home transfer. The plan changed to Central, Fort, Marina in each recording. 320px low-power checks found no overflow in either language for the planner, shared plan, Live or Saved. A tight crop on the drawn boat in the weather test was flagged for the final pass.

Check and all 25 QA suites passed. Sixteen additional axe scans in dark Tamil at 320px and light English at 1440px found no violations. Contrast sampling on Home and Time Travel needs manual follow-up where backgrounds are partially covered.

### Phase 8 · Performance, accessibility and polish

Changed home/day.js, print.js, tide.js, main.js, catalog/cards.js, shared/ui.js, live/live.css, tests/edition.mjs, tests/features.mjs, scripts/profile.mjs and scripts/walkthrough.mjs. Added home/plates.js, offscreen.js and tide-worker.js. Updated the README, architecture, artwork and review guides. Directory plates now choose responsive renditions. Low-power previews retain smaller assets. The Live illustration uses the full boat framing. Static mode also fixes the bus at a single position.

The first isolated pass (8a) scored 65, with LCP of 2.91 s and total blocking time of 1,655 ms. The two largest tasks belonged to the tide bundle. Move context setup, compilation and texture uploads to a dedicated worker on compact screens with OffscreenCanvas. The worker adds about 5 kB transferred on supported phones. It has no animation clock. The shared queue sends the newest frame and drops superseded positions. The worker terminates with the view. Keep the original canvas on desktop and for unsupported or failed worker initialization. The first worker pass (8b) reached 92 but still took 3.05 s to paint the largest element. Giving the decoded poster two frames before the low-priority textures brought LCP to 2.44 s (8c). Repeated isolated mobile simulations (8d, 8e, 8f) scored 96, 96 and 95. Each scored 100 for automated accessibility. LCP ranged from 2,435 to 2,436 ms, CLS was 0.00015, and blocking time ranged from 133 to 138 ms.

The first phase 8 check passed. QA passed 22 suites and exposed two testing assumptions and one installation regression. Removing the MapLibre bundle and worker from offline installation saved about 373 kB but broke the first visit to a map in a tab opened before an upgrade. Restored full installation. The offline renderer and foreground lazy imports remain unchanged. Tested real WebGL context loss on the transferred surface and again on the direct canvas. Both recovered via the video fallback. A Chromium flag blocked WebGL only on the main thread, so the existing no-WebGL fixture now covers the worker's OffscreenCanvas prototype too. Kept the checks for no unsolicited clip transfer, playback, pause and all three film clips.

The final review includes 72 bilingual viewport images, the full scroll and transition videos, and 36 route checks at 320px with low power and reduced motion enabled. None overflowed the document. The worker, direct renderer and forced worker startup failure all released the worker on navigation. Manual review and paired screenshots sampled text over the nine Home areas in English and Tamil, including image and pseudo-element backgrounds. The lowest sampled ratio was 4.90 to 1 in the archive heading. The historical comparison has its own label and divider checks. These samples supplement the axe and keyboard checks. They do not establish an independent WCAG certification.

## Final report

All eight phases are complete in the working tree. No new application dependency, third-party artwork, external data provider or generated photograph was introduced. All checks used Node 26.15.0. No commit or deployment was made.

| Check | Result |
| --- | --- |
| `npm run check` | Passed lint, 83 deterministic tests, 628 asset checksums, Vite production build and HTTP smoke test |
| `QA_JOBS=4 npm run qa` | All 25 suites passed, including the strengthened context-loss, unavailable-service and drag checks |
| Mobile Lighthouse | 95 performance, 100 automated accessibility, LCP 2.16 s, CLS 0.00015, total blocking time 219 ms |
| 390 × 844 and 1440 × 900 | 570,020 and 761,025 foreground bytes. The first-install probe recorded 355 service worker requests and 12,800,275 bytes including response headers |
| Scroll | 59.9 and 59.7 fps, 95th percentile frame gaps of 16.7 and 16.8 ms, zero observed tasks over 50 ms during the 8.5 second scroll |
| Layout | 18 states per language and size. Zero document overflow in 72 normal captures and 36 additional 320px low-power checks |

A separate run of `scripts/profile.mjs` with 150 ms latency, a 500 kB/s download cap and the HTTP cache disabled produced 59.9 fps at both sizes, again without scroll long tasks. The mobile poster painted in 956 ms and the moving artwork appeared in 2,272 ms under this network-only profile. The shader conserves power at rest with 30 draws per second. The desktop pointer sample reached 57.5 WebGL submissions and 59.0 compositor presentations per second. These measurements use different timing and CPU settings from Lighthouse.

The 900 kB budget passes for the foreground page. Counting installation traffic makes a new visitor's total network cost higher than that budget. The offline download protects access to the guide after a disconnection or upgrade. Large build warnings concern deferred scene and map bundles. The mobile tests emulate screen size, touch and density using Chromium on the development computer. A physical mid-range phone, real sensor input and assistive technology testing with a screen reader remain unverified.

The `baseline` and `8` folders under `test-results/coromandel` contain the before and after captures, measurements and playback files. The longer `8/journey-390.webm` and `8/journey-1440.webm` recordings show the complete Home sequence and transitions into the directory, place reader, planner and postcard collection. The passing logs are in `8h`. Keep these local review files separate from releases.

### Follow-up · Park Town framing

The image and depth canvas used the height of both the flyover list and the planning link. At 1440px that hid the bottom 210px of the scene. The panorama and its shading now share the flyover row, with the station anchored at the lower left. Up to 760px the picture occupies its own row above the links. This replaces the conflicting heading offsets that enlarged the image at 701–760px. The source print and depth effect are unchanged. The bilingual legibility test now checks that the planning link clears the artwork and that the narrow layout keeps the text underneath it.

Node 26 check and all 25 QA suites passed. The revised framing passed 30 geometry checks across Chromium, Firefox and WebKit. The lowest flyover text contrast sampled was 6.67 to 1. Before and after screenshots and two motion recordings are in `test-results/clock-tower`.

### Follow-up · One-click theme switching

The header and menu use one button that names the action it will perform. The moon switches to dark and the sun switches to light. Keeping the same button in place preserves keyboard focus and avoids opening a dialog. On narrow screens the wordmark can wrap at the space between words so the switch remains visible with a 44px target in both languages.

Light is the default before first paint, including on devices that prefer dark. An explicit choice persists in `scape:appearance` and synchronizes across tabs. Home's day and night shortcuts also select the matching theme and retain their chapter jumps. Dusk and scrolling leave the preference alone. The header switch leaves the artwork and reading position in place.

Changed `src/appearance.js`, `src/main.js`, `src/shared/navigation.js`, `src/home/home.js`, `src/styles/styles.css` and `src/styles/shell.css`. Updated the appearance, browser, craft and contrast tests to cover direct activation, focus, offline restoration and both themes over the same night scene.

Node 26 check and all 25 QA suites passed. In Chromium at 390px, switching twice preserved the URL and scroll position in all nine views in English and Tamil. The resting header icon contrast measured 11.91 to 1 in light mode and 14.25 to 1 in dark mode. Chromium, Firefox and WebKit passed 12 additional browser and viewport checks down to 320px. Screenshots, recordings and logs are in `test-results/theme`. These checks used emulated viewports. Physical devices and screen readers were not tested.

### Follow-up · Home contrast on the first theme change

After a refresh in Safari, the first click on the moon changed the text immediately. The animated painting stayed bright behind it until a small scroll. In `src/styles/edition.css` the shade now sits between the artwork and the text. This lets the browser paint the sky colour and title together without changing the mask on a running WebGL canvas. The same layer blends the phone illustration into the sky. The night painting retains its own light and the controls remain clickable.

The regression in `tests/edition.mjs` simulates the missing artwork mask and checks the rendered title pixels in both directions at scroll position zero. It failed on the original CSS. I reproduced the issue on the live site in Safari and verified the local fix there. The WebKit recording showed 14 frames with the dark header over a bright title background before the fix and zero after. The lowest sampled dark-mode title contrast across both languages and all three lighting states was 5.89 to 1.

Node 26 check and all 25 QA suites passed. WebKit comparisons before and after a 30px scroll covered all nine views at 1440px in English and 390px in Tamil. No other view showed the issue. A headless Firefox recording included partially drawn frames, including parts of the header. All 48 direct Firefox captures and 48 WebKit captures during repeated switches and scrolls passed. Physical phones were not tested. Logs, recordings and the first-click comparison are in `test-results/repaint`.

## Round 2 · Following the coast

### Baseline and storyboard

The checkout was clean. On Node 26.15.0 the original check passed 83 tests plus the build check. All 25 QA suites passed. Captured four continuous Home scrolls and 32 inner-view screenshots in Chromium at 390 × 844 and 1440 × 900, in English and Tamil. Evidence for each pass lives under `test-results/coromandel/round2-*`. The two sets of scrolls follow the full length of the document over 14.5 seconds, with a pause at each end.

The original recordings showed a strong moving cover, then a succession of unrelated edges. The flat bus, repeated place tiles and lighthouse outline changed the medium of the illustration. At the night entrance the panorama could start painting only after reaching the screen. The inner pages spent their first screen on similar titles and small separate panels.

The new sequence follows the shapes of the existing prints. Water curls into the postcards. A passing auto crosses Central. The painted station gives way to its photographic arch, then a trail passes through the 1914 map and reaches Marina. The sun goes behind the tower, the boat crosses the foreground and the horizon darkens into the clock tower at Park Town.

### Home and motion

Changed `src/home/{home,street,day,lights,rooftops}.js`, `src/home/journey.css`, `src/main.js` and `src/history/time-map.js`. The six market layers move at different rates on the shared frame queue. The auto travels furthest. The archive reveals the present-day street layer as it enters and hands control to the first pointer, focus or input event. The registered slider, keyboard controls and all four stops remain available with motion turned off. A 520px lead gives the night print time to decode and the transparent WebGL canvas keeps it visible through a cleared frame. The closing plan link stays outside the panorama.

The first crops exposed white corners, obscured the station and showed a second sun. Recut the stalls and tower, reduced the auto and excluded the printed sun from the boat layer. Check and all 25 suites passed. The four intermediate scrolls in `round2-home` still showed a pause between the station and the comparison. The polish pass moved the Central arch up into the street, staggered the photo stops around the sheet and let a pale copy of that same map move behind its margins. The phone layout keeps the shorter travel distance between photo and label.

### The guide

- `src/catalog/discover.js` and `index.css` give a leading image the width of two mobile Discover columns. The other places share rows. Saved opens as a collection with a bound cover, two painted stamps, collection tabs and an open spread for the postcards. The same controls fold into a short strip on the phone.
- `src/history/history.js` and `history.css` put the draggable time scale against ink, over a large historical plate with a projecting date panel. The first mobile prototype covered the engraving credit. Reserving the second grid row for the caption fixed the overlap.
- `src/map/explorer.js` and `explorer.css` group the layer controls into one bar. The place key gives way to a photo panel with catalogue coordinates on wide screens. A full-width bottom sheet on taller phones keeps the pin above the actions. Short landscape screens retain the compact controls.
- `src/planner/plan.js` and `plan.css` pair a painted train ticket with a list of ready-made days. A filled day gets a north-up sketch of its direct legs alongside the total straight-line distance. The separate travel estimates still use the routing graph. Reordering changed the example to Central, Fort and Marina in both guide recordings.
- `src/live/live.js` and `live.css` make the clock and daylight print one large surface, with the forecast alongside, air quality below and a transport timetable across the page. The print requires current model data. In the failure recording the clock and retry controls remain available.
- `tests/craft.mjs` adds regression checks for the mobile feature and paired results, source-link visibility, offscreen decoding and black rows across the night join. Existing assertions remain in place.

The inner-view pass cleared check and all 25 QA suites. Dragging the timeline in the two recordings reached 1977 and 2015 respectively. The inner-view images and reordering, failure, timeline and map recordings are in `round2-proto-inner` and `round2-inner`. The pass used existing artwork and local data throughout. No new assets or dependencies were required.

### Final review and measurements

Polished `journey.css`, `home.js`, `day.js`, `explorer.js` and `explorer.css`. The second video review showed the arch taking over from the market and the archive remaining in motion until the reader takes the slider. On the phone a collapsing heading margin left a pale gap below the market. Containing the margin inside the overlapping scene removed the gap. The first contrast sample also caught the route behind Tamil metadata and small captions against the archival texture. The route now fades before the labels, the texture is lighter and the captions use the full ink colour. The architecture and artwork notes describe layer ownership and crop sources.

| Production build, Chromium | Before | After |
| --- | ---: | ---: |
| Mobile Lighthouse performance / accessibility | 93 / 100 | 93 / 100 |
| Mobile LCP | 2.469 s | 2.441 s |
| Mobile CLS | 0.00036 | 0.00020 |
| Lighthouse total blocking time during load | 244 ms | 259 ms |
| Home foreground transfer, 390 / 1440 | 570 / 761 kB | 572 / 763 kB |
| Scroll frame rate, 390 / 1440 | 60.0 / 59.8 fps | 60.0 / 59.9 fps |
| 95th percentile frame interval, 390 / 1440 | 16.7 / 16.8 ms | 16.8 / 16.8 ms |
| Scroll tasks over 50 ms | 0 | 0 |

The foreground profile used cold pages with service workers blocked. The 8.5-second scroll sample began after the cover settled. Neither initial foreground request list included the map, video or 3D film. A separate first installation downloaded 12.80 MB across 355 service worker responses, in addition to the page. Counting the offline cache puts a fresh installation over 900 kB. Keeping the established offline guide available through upgrades was the reason to retain that transfer.

- At 390 × 844, 30 captures entering and returning to night across Chromium, WebKit and Firefox in English light and Tamil dark showed zero black rows. After 170px of vertical scroll Chromium and WebKit moved Central 3.7px, pedestrians 18px and the auto 47.8px. In all six runs the divider moved from 61 to 44 percent and stayed at the keyboard-selected 45 percent after more scrolling.
- All 36 reduced-motion and low-power probes at 320px had zero horizontal overflow and no moving Home canvas or video. Sixteen additional axe scans found zero violations. Automated contrast checks needed manual follow-up for layered Home and timeline text. After adjustment, 291 glyph samples in 44 Home regions had a minimum contrast of 5.0 to 1. These checks used emulated viewports. A physical mid-range phone, touch sensors on hardware and screen reader operation remain unverified.
- The local comparison viewer `test-results/coromandel/round2-review.html` pairs all eight Home videos and 64 guide screenshots. The `round2-before` and `round2-after` directories hold recordings, frame sheets, check and QA logs, Lighthouse reports and scroll traces. Additional motion, layout and legibility measurements are in `round2-after/seam.json`, `round2-polish3/narrow.json`, `round2-polish3/ink.json` and `round2-polish2/axe.json`. The recordings and reports are local review outputs, outside the app bundle.

Final Node 26.15.0 verification passed `npm run check` (83 tests and the build check), all 25 `npm run qa` suites and `git diff --check`. The viewer played all four pairs and decoded every paired screenshot locally.

## Home parallax follow-up

### What moved incorrectly

Reviewing the scroll recordings from `b7255d8` frame by frame showed that the boat and skyline travelled together, the market barely shifted while it was visible, and the prints could slide far enough to uncover their backing. The measured gap reached 12px at 390 × 844 and 17px at 1440 × 900. A fallback video waiting for playback could stop the entire journey. A 1366 × 768 laptop missed the lighthouse ascent. In Tamil at 1024 × 820, selecting 1844 grew the panel from 784px to 837px, moving the next chapter while scrolling.

### Changes and visual review

- In `src/home/day.js`, `tide.js` and `tide.frag`, the moving shore carries its lighting and landmark targets. The heading, boat and sun move at distinct rates. The tide updates its scroll position on re-entry and resize. Video playback permission is independent of scroll motion. Explicit pause, reduced motion and low power keep their static behaviour.
- In `src/home/journey.css` and `day.js`, the postcard photos fill 120% of their crops and travel at most 7.5% either side of centre. The six market layers pan fastest while the auto is visible. Each highlight travels with its save button. The map still accepts direct input and a swipe over the caption no longer stops the reveal.
- In `src/home/lights.js` and `journey.css`, the desktop readings reserve the height of the longest story while only the selected one is interactive. The first revision let the tower float and the palms touch the map link. Anchoring the tower to the waterline and moving the boat strip independently solved both. A second review at 960 × 660 found the Tamil link below the viewport during the pinned sequence. A wider reading column, a two-line Tamil title and a height limit on the tower kept the link and the lantern in view. Phones keep all four years available manually so longer text can scroll freely.
- `tests/craft.mjs` now checks landmark alignment, crop coverage and lighthouse position, year order and link visibility in both scroll directions. `tests/features.mjs` checks three distinct market speeds with WebGL unavailable, before opting into video. No new dependencies or media were added to the app.

### Verification

Both rounds of `npm run check` (83 tests and the production build check) and `npm run qa` (25 suites) passed on Node 26.15.0. Final visual checks covered the following.

- At 390 × 844, a 170px scroll moved Central 6.1px, the pedestrians 30.7px and the auto 76.2px in Chromium and WebKit. Before this follow-up those distances were 3.7, 18 and 47.8px. Firefox also showed three distinct speeds. All 30 samples entering and returning from night across the three engines in English light and Tamil dark were free of black rows. The comparison stopped moving after a manual adjustment in all six runs.
- The postcard gap measured 0px across ten viewport and language combinations from 320 to 1920px. The pinned panel height at 1024 × 820 in Tamil stayed at 748px for all four years. At 1366 × 768 in English it stayed at 691px. Each year was reachable in reverse.
- Separate 320px checks in both languages showed zero scroll-driven displacement after images decoded and zero horizontal overflow under reduced motion, low power and a saved pause. In 44 Home regions, the minimum sampled contrast across 290 text samples was 5.34 to 1.

| Production Chromium, final build | Result |
| --- | ---: |
| Mobile Lighthouse performance / accessibility | 94 / 100 |
| Mobile LCP / CLS | 2.364 s / 0.00020 |
| Initial foreground transfer, 390 / 1440 | 573 / 764 kB |
| Average frame rate, 390 / 1440 | 60.0 / 59.9 fps |
| 95th percentile frame interval, 390 / 1440 | 16.8 / 16.7 ms |
| Scroll tasks over 50 ms | 0 |

The 8.5-second scroll profiles started after the hero settled. The initial request lists excluded map, 3D film and video. The foreground measurements exclude the separate offline installation, which last measured 12.80 MB in the Round 2 audit. A fresh installation including that cache exceeds the 900 kB target. The tests used browser emulation. Physical phone performance, tilt and screen reader use remain unverified.

Open `test-results/parallax/review.html` locally to compare full scrolls at 390 × 844 and 1440 × 900 in both languages. The `before` videos come from the last Round 2 production build. The `final` directory holds the new videos, frame sheets, test logs, contrast and motion reports. The additional viewport captures and geometry measurements are in `final-layout`. These outputs stay outside the published guide.

## Photo framing and guide polish

This pass preserves the layouts, navigation and media from `157285d`.

- **Home.** At both widths, the enlarged square and round crops cut the top off Chennai Central and San Thome Basilica. In `src/home/journey.css` Central and Marina now use the full rectangular photographs. Kapaleeshwarar and San Thome use shallow arches over the sky. Each photograph sets its own height, including the portrait of the basilica. `src/home/day.js` moves the complete stop so its image, bookmark and label stay together. The first pass left some bookmarks outside the image when a short caption centred the group. Aligning the photo to the leading edge and keeping a 44px control inside the frame fixed the drift. Reduced the gaps around the map and between the two coastal stops.
- **Night.** The mobile join previously covered the painted crescent with a reddish haze. A short transition through the dark blue of the water now ends before the moon. The original desktop treatment and the backing image behind the depth renderer remain in place.
- **Plan.** Multiplying the train print against the dark panel hid most of its detail. In `src/planner/plan.css` and `src/styles/atlas.css` the illustration now blends with a light paper background independent of the text panel. Checked the street, lighthouse, night scene, Saved artwork, Discover, Time Travel, walk and filled plan in dark mode.
- **Live and Saved.** In `src/live/live.css` the desktop clock spans the height of the weather and air quality panels in two equal columns. Checked the loaded and unavailable states. In `src/catalog/index.css` the empty collection joins the album cover to a single facing page, with the illustration at its foot. Filled albums keep their scrolling layout.

### Review

Open `test-results/polish/review.html` for 48 pairs covering 390 × 844 and 1440 × 900, English and Tamil, light and dark. The first Live captures showed the loading message. The comparison uses extra captures from `before-live` with the original Live stylesheet after the feeds settled. The desktop clock may differ by a minute. The default comparison uses the app's model responses. The project's weather fixture and the unavailable state were checked separately.

On Node 26.15.0, `npm run check` passed 83 tests and the production build check. All 25 `npm run qa` suites passed. `tests/craft.mjs` now checks all four photos against their original proportions and verifies that their bookmark targets fit inside them at both widths. The final screenshots had no horizontal overflow. Eight additional 320px checks in low power and reduced motion passed. Thirty mobile night samples across Chromium, WebKit and Firefox showed no black rows. Across 44 Home regions the lowest of 286 text contrast samples was 5.37 to 1.

The mobile Lighthouse run scored 93 for performance and 100 for accessibility, with 2.408 s LCP and 0.008 CLS. Initial foreground transfer was 573 kB at 390px and 764 kB at 1440px. The two 8.5-second scroll profiles averaged 60.0 and 59.9 fps with no tasks over 50 ms. These are browser measurements with the service worker blocked for the foreground profiles. The separate offline installation still exceeds 900 kB and was outside this visual pass. Physical device performance and screen reader operation remain unverified. No new media, dependencies or external services were added.

The local scroll comparison in `test-results/polish/scroll.html` pairs the four previous production recordings with the final English and Tamil scrolls. All four pairs played and scrubbed together.
