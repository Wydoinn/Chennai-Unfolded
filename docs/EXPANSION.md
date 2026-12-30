# Chennai Unfolded expansion · 29 December 2026

## What changed

The live site already had a bilingual atlas, cinematic waterfront and film, archive overlays, Metro, saved days, local routing, offline assets and automatic city updates. I reviewed Home, Discover, Map, Plan, History and Live in Chromium at 360, 768 and 1440 px. The working copy was ahead of the public directory. It included six extra North Chennai pins, backups, three published schedules and two neighbourhood pages. The comparison below uses that working copy. The main gaps were uneven coverage, little structured access evidence and weak connections between place stories, searches, maps and practical trip timing.

| Measure | Original workspace | First expansion | Current |
| --- | ---: | ---: | ---: |
| Catalog records | 135 | 177 | 194 |
| Non-Metro records including transit | 84 | 126 | 143 |
| Metro stations | 51 | 51 | 51 |
| Distinct non-Metro area labels | 40 | 59 | 70 |
| Static area pages | 2 | 59 | 70 |
| Editorial collections | 4 | 26 | 30 |
| Historical chapters | 7 | 11 | 11 |
| Published recurring schedules | 3 | 8 | 11 |
| Gallery assets | 129 | 129 | 194 |
| Street anchors per walking or driving network | 127 | 127 | 185 |
| Cycling anchors | 0 | 0 | 96 |

The [source register](DATA_SOURCES.md#expansion-sources-and-review-register) lists the 59 additions with coordinates and evidence. These include 19 rail or MRTS stations, five bus points and 35 other places. The latest 17 are Luz Church, Ramakrishna Math, Wallajah Mosque, Annai Vailankanni Shrine Basilica, Tiger Cave, Higginbothams, Tamil Nadu Police Museum, Langs Garden Park, Ega Cinemas, Ashok Nagar Circle Library, Agatheeswarar and Velveeswarar Temple, Sri Sai Nagar Park and bus points at Manali, Mogappair West, Poonamallee, Kelambakkam and Sholinganallur. The first 42 include Madhavaram Botanical Garden, Anderson Church, Madras War Cemetery, the Koyambedu wholesale market, a Jain temple, AVM Heritage Museum, Roja Muthiah Research Library, VGP Marine Kingdom, two sports venues and five dining branches.

Verification here means desk review of identity and published location. Secondary references include maps and directories. Entry, operating status, physical accessibility and Tamil editorial quality have no blanket verification. The app marks 21 locations as context only and excludes them from suggested visits.

## Implemented

- The [image and access review](IMAGERY.md) covers the last 29 missing photos, 99 new descriptions for existing images, replacement visitor links and dated accessibility evidence. All 51 Metro pages have street lift information, 47 identify a lift entrance and 38 identify a parking entrance. Discover filters use these separate records.

- Discover combines English and Tamil search, aliases, typo tolerance, area and zone filters, reported facilities, regular hours, visit history, transport proximity and radius filters. The map displays the matching IDs. Straight-line distances and approximate zones are labelled separately from street estimates.
- Bilingual guides connect local stories with nearby transport, food, parks, markets, other areas and plan previews. The 26 new collections are listed below. Six linked photography trails include side light, sunrise, dusk, after-dark and seasonal suggestions. The 69 added Commons photographs have paired descriptions and file-specific credits. Four dated chapters connect railway, factory, library and cinema history to places and trails.
- Plan checks times in Chennai, closures, known adult charges, mapped walking distances and transfer allowances. Suggestions support an origin, dates, interests, area, family and wheelchair requirements, indoor or outdoor settings, meals and multiple days. A forecast can supply sunrise, sunset, peak rain probability and a link to indoor alternatives. Users can preview stops and download tentative calendar files. Existing editing, sharing and printing remain available.
- New offline street graphs support walking, driving and limited mixed-traffic cycling. The historical comparison keeps its own road snapshot. Discover searches 1,096 named bus stops and stations by text or reference. Place pages report nearby stops and Plan checks ordered pairs in 41 partial bus relations. 179 catalog pins have a mapped stop within 1 km in a straight line.
- Named lists, selected-pin sharing, visited-area totals and backup merging stay local. The offline guide includes installation checks, large-photo removal, a persistent offline notice and previously opened static pages. No external tiles are archived.
- Live separates dated editorial picks, seasonal information, automatic listings and cancellation or postponement notices. The existing 19 publication resources continue to refresh. BAPASI is a manually reviewed addition. [Maintenance and moderation](CITY_UPDATES.md#editorial-calendar) document expiry, portable evidence files, validation, deduplication and the private decision journal. A standalone Node host can opt into a private inbox. It is disabled by default.
- Static HTML covers 194 places, 70 areas and 30 collections with a bilingual index, internal links, breadcrumbs, social previews and structured data. Absolute metadata and sitemap generation use the configured production origin. The interactive query routes still share the application shell. Fresh calendar listings with a venue receive Event microdata. No permanent event URLs are generated.

### New collections

| Collection | Collection |
| --- | --- |
| Tamil cinema heritage | Tamil print & reading rooms |
| From platform to factory | Rainy-day Chennai |
| Science with children | Arches of Madras |
| Sacred streets | Tanks and towers |
| Water and the growing city | Green Chennai |
| First light on the Marina | Street photography at dusk |
| Margazhi stages | Weekend on the south coast |
| Signals from the harbour | Chennai by suburban rail |
| A first day in Chennai | Tiffin and temple streets |
| North Chennai at the table | Match day in Chennai |
| On screen in Chennai | Gardens by Metro |
| Short rides in T. Nagar | A student’s reading day |
| Anna Salai after dark | Gardens after the rains |

## Measurements and checks

| Local production build | Original workspace | Current |
| --- | ---: | ---: |
| Entry JS, raw / gzip, kB | 274.17 / 79.22 | 393.54 / 110.11 |
| Entry CSS, raw / gzip, kB | 53.78 / 13.90 | 56.15 / 14.42 |
| Vite build, single run | 813 ms | 943 ms |
| Unit and release checks | 52 | 68 |

Deferring Discover, Saved, History, Live and the film controls reduced entry JavaScript from 121.12 to 110.11 kB gzip (9.1%) in this pass. Entry CSS fell from 14.74 to 14.42 kB gzip. The original workspace was smaller. The planner helper and bus lookup load on demand at 5.44 and 2.18 kB gzip respectively. Vite continues to warn about the lazy 530 kB scene and 1,010 kB map chunks. Search normalizes terms at first use and reuses them. The Node microbenchmark of ten mixed queries repeated 100 times after warmup, excluding rendering, recorded a median of 0.20 ms and p95 of 0.33 ms on the final catalog. Before the search optimization the intermediate catalog took 0.45 and 0.63 ms respectively.

The two local Chromium profiles, taken before the Metro display follow-up, used cold caches, simulated 4G with 150 ms latency and the same viewports. The earlier run overlapped with other tests. These single runs cannot establish field performance.

| Measurement | Before image pass | Updated |
| --- | ---: | ---: |
| Mobile 390 px FCP / LCP | 656 / 1,168 ms | 584 / 1,060 ms |
| Desktop 1440 px FCP / LCP | 572 / 2,184 ms | 572 / 2,124 ms |
| Layout shift, mobile / desktop | 0.0002 / 0.0009 | 0.0002 / 0.0009 |
| Initial transfer, mobile / desktop | 610 / 1,150 kB | 600 / 1,141 kB |
| Installed offline cache | 214 files, 9.35 MB | 250 files, 10.18 MB |

The 29 new thumbnails account for 809 kB of the cache increase. The worker keeps the guide modules available offline and loads full-size place photos on demand. The entry page defers route code. The gallery uses responsive sizes on story pages and falls back to a second local rendition when loading fails.

- Node 26.15.0. Lint, 68 tests, 449 checksummed assets, production build, HTTP smoke and graceful shutdown passed. Dependency audit found zero known vulnerabilities. No new application dependencies or paid services were added. The optional offline data preparation uses Python with osmium, NumPy and SciPy.
- All 19 browser suites passed across Chromium, WebKit and Firefox. The Metro follow-up adds [station visibility tests](IMAGERY.md#metro-visibility-checks). Coverage includes 320, 360, 390, 430, 768, 1024, 1440 and 1600 px. It includes the atlas, saved days, backup restore, calendars, mobility, film, history, accessibility, expiry, offline recovery and worker replacement. All 194 stories opened in both languages offline with 194 images decoded per language. A separate first-visit test forced failures of both image sizes and checked the Tamil caption layout. Walking, driving and cycling graphs passed connectivity checks.
- A local crawl of 295 directory pages found 295 unique titles, matching canonicals, 488 parseable JSON-LD blocks and no broken local links among 491 paths checked. Eleven HTML-only samples fit at 320 px with images in all three engines.
- Automated accessibility checks found no violations on sampled views. Manual review is still needed for some contrast checks over imagery. Fixed Tamil filter overflow and hidden mobile photography links at 320 px. Keyboard and reduced-motion workflows passed. Independent screen reader and native Tamil testing remain outstanding. No WCAG certification is claimed.
- One earlier in-memory publisher refresh returned 19 successful resources, 73 events, seven reports, one notice and four venue rows. Availability varies. Controlled tests include schedule changes, expiry, rain data, recovery and duplicate handling. A local browser test confirmed the review file sent nothing on preparation, an explicit send recorded one private receipt, and the public server could not expose the journal. Journal tests covered approval, rejection, duplicates and throttling.
- The latest link pass returned 200 for 215 of 248 URLs. It reported no 404 or 410. The remaining [33 were deferred or unconfirmed](IMAGERY.md#link-review), including 17 OpenStreetMap links, operator sites, map directories, cultural institutions and archives. Respect robots rules and review manually. A broken Victoria Public Hall PDF was replaced in the first pass. The offline comparison matched all 17 directly cited OpenStreetMap points to the regional extract, including those blocked from automated web checks. HTTP results do not establish current service or content accuracy.

## Partial coverage and editorial choices

- The 70 labels include corridors, suburbs and day trips. Thirty have dedicated introductions, others use a local story and 44 contain only one non-Metro record. Some areas have only a transit point. Parry’s and Sowcarpet appear under George Town. Zones are approximate discovery aids. Surveyed neighbourhood polygons and comprehensive multi-stop walks remain unavailable.
- The 194 gallery entries comprise 172 place photographs, 21 labelled contextual photos and one labelled illustration. The four station diagrams remain under station details. The [replacement list](IMAGERY.md#what-each-place-image-represents) identifies outstanding exact-site images. The 1914 map and archival images remain in use. No new historical sheet was added.
- Four static adult admission amounts, including one free listing, support admission caps. Unknown fees are excluded from capped suggestions. Two records report wheelchair provision. Check station lifts and beach boardwalks before travel. Venue-specific ramps, restrooms and manual wheelchair restrictions do not establish a step-free route. Museum and DakshinaChitra hours conflict across sources. Check temporary closures, holidays, worship and photography rules. Stroller access, sensory conditions and public amenity directories remain incomplete.
- Suggestions use a geographic heuristic with time checks. Weather informs decisions without changing the itinerary automatically. Shared previews carry stop IDs. The road graphs exclude some pins and omit traffic and turn restrictions. The cycle filter rejects long or circuitous legs. Mixed traffic, surface, last-metre access and crossings require local checks. The bus sample is static, only 151 stops carry Tamil names and route coverage is incomplete. There is no live tracking, full GTFS feed, comprehensive fare calculation or guaranteed connection.
- File review needs an editor and private handoff. Online review needs [standalone storage and configuration](PRODUCTION.md#optional-private-review-inbox). Neither is a hosted public moderation service. Vercel keeps file-only review. Publisher failures, event exceptions, eligibility, access and licensing need [ongoing review](DATA_SOURCES.md#maintenance-intervals).
- Pulicat and Nanmangalam were withheld pending conservation and public-access checks. Retteri and Ambattur lakes need reliable public viewpoints. Armenian Street, Kothawal Chavadi and Moore Market need distinct verified locations. Thiruvanmiyur Beach and Phoenix Marketcity remain candidates. Koyambedu market is maintained separately to avoid duplication. ICF and the Periyar science campus are represented via existing museum and planetarium entries. No production-floor entry is implied. Broken Bridge, Ennore Creek, Sri Sai Nagar Park and Wallajah Mosque are among the context-only points.

See [data contracts](ARCHITECTURE.md#expansion-data-contracts), [test instructions](REVIEW.md), [source details](DATA_SOURCES.md) and [earlier workspace notes](CHANGES.md). This is a local production build. No release was deployed.

## Rail and bus follow-up

The [transport register](TRANSIT.md) covers the subsequent 105-station rail directory and 5,438-stop bus directory. The original 194 editorial place IDs and their images are unchanged. The two new offline indexes add 1,008,730 compressed bytes and bring the manifest to 451 assets. The dedicated transit checks cover stop references, service order, missing calls and fares, Tamil layouts, offline routing and saved entries.

## Transport imagery follow-up

The [rail image register](IMAGERY.md) covers 105 stations and eight corridor photographs. The asset manifest includes 627 entries. All 75 automated checks and the production smoke test passed. The transit browser tests exercise phone-sized maps, photo filtering, text-only MTC routes and offline access.
