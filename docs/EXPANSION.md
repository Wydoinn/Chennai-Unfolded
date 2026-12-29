# Chennai Unfolded expansion · 29 December 2026

## What changed

The live site already had a bilingual atlas, cinematic waterfront and film, archive overlays, Metro, saved days, local routing, offline assets and automatic city updates. I reviewed Home, Discover, Map, Plan, History and Live in Chromium at 360, 768 and 1440 px. The working copy was ahead of the public directory. It included six extra North Chennai pins, backups, three published schedules and two neighbourhood pages. The comparison below uses that working copy. The main gaps were uneven coverage, little structured access evidence and weak connections between place stories, searches, maps and practical trip timing.

| Measure | Before | After |
| --- | ---: | ---: |
| Catalog records | 135 | 177 |
| Non-Metro records including transit | 84 | 126 |
| Metro stations | 51 | 51 |
| Distinct area labels excluding Metro | 40 | 59 |
| Static area pages | 2 | 59 |
| Editorial collections | 4 | 26 |
| Historical chapters | 7 | 11 |
| Published recurring schedules | 3 | 8 |
| Gallery assets | 129 | 129 |

The [source register](DATA_SOURCES.md#expansion-sources-and-review-register) lists every addition, coordinate and citation. The 42 new records cover 19 suburban rail or MRTS stations and 23 other places. These include Madhavaram Botanical Garden, Anderson Church, Madras War Cemetery, Koyambedu Wholesale Market, Chandraprabhu Jain Temple, AVM Heritage Museum, Roja Muthiah Research Library, VGP Marine Kingdom, two sports venues and five dining branches. Names and points were checked against published sources. Some sources are secondary. There was no field inspection, comprehensive operating-status verification or independent Tamil review.

## Implemented

- Discover combines English and Tamil search, aliases, typo tolerance, area and zone filters, reported facilities, regular hours, visit history, transport proximity and radius filters. Map results shares the matching IDs. Straight-line distances and approximate zones are labelled separately from street estimates.
- Bilingual guides connect local stories with nearby transport, food, parks, markets, other areas and plan previews. The 22 new collections are listed below. Existing gallery images supply credited covers where available. Four dated chapters connect railway, factory, library and cinema history to places and trails.
- Plan checks times in Chennai, closures, known adult charges, mapped walking distances and transfer allowances. Suggestions support an origin, dates, interests, area, family and wheelchair requirements, indoor or outdoor settings, meals and multiple days. A forecast can supply sunrise and sunset. Users can preview stops and download tentative calendar files. Existing editing, sharing and printing remain available.
- Named lists, selected-pin sharing, visited-area totals and backup merging stay local. The offline guide includes installation checks, large-photo removal, a persistent offline notice and previously opened static pages. No external tiles are archived.
- Live separates dated editorial picks, seasonal information, automatic listings and cancellation or postponement notices. The existing 19 publication resources continue to refresh. BAPASI is a manually reviewed addition. [Maintenance and moderation](CITY_UPDATES.md#editorial-calendar) document expiry, portable evidence files, validation, deduplication and the private decision journal.
- Static HTML covers 177 places, 59 areas and 26 collections with a bilingual index, internal links, breadcrumbs, social previews and structured data. Absolute metadata and sitemap generation use the configured production origin. The interactive query routes still share the application shell. Transient event pages and Event schema are outside this build.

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

## Measurements and checks

| Local production build | Before | After |
| --- | ---: | ---: |
| Entry JS, raw / gzip, kB | 274.17 / 79.22 | 370.24 / 107.48 |
| Entry CSS, raw / gzip, kB | 53.78 / 13.90 | 57.05 / 14.64 |
| Vite build, single run | 813 ms | 695 ms |
| Unit and release checks | 52 | 60 |

Entry JS grew by 28.26 kB gzip. The planner helper loads on demand at 5.18 kB gzip. The scene and interactive map remain large lazy chunks at about 530 and 1,010 kB raw. Vite still warns about these. Deferring normalization until first search and reusing terms reduced median search time from 0.45 to 0.17 ms and p95 from 0.63 to 0.31 ms on the expanded catalog. This was a Node microbenchmark of ten mixed queries repeated 100 times after warmup, excluding rendering.

The live baseline recorded first contentful paint of 568 / 564 / 568 ms at 360 / 768 / 1440 px. The local Chromium profile used simulated 4G, cold browser cache, 150 ms latency and concurrent test activity. Mobile at 390 px recorded FCP 576 ms, LCP 1,060 ms and CLS 0.0002. Desktop at 1440 px recorded FCP 568 ms, LCP 2,148 ms and CLS 0.0009. The final offline cache held 175 files, about 8.1 MB encoded. The environments differ. These single runs cannot establish a speedup or field Core Web Vitals.

- Node 26.15.0. ESLint, all 60 tests, asset manifest verification, production build, HTTP smoke test and shutdown passed. Dependency audit reported zero known vulnerabilities. No new dependencies or paid services were added.
- The 18 browser suites include Chromium, WebKit and Firefox and exercise 320, 360, 390, 430, 768, 1024, 1440 and 1600 px. All 177 stories opened in each language with 129 gallery assets. The two street graphs each passed connectivity checks on 127 anchors. Workflows include backup restoration, correction and calendar downloads, map scope, film, archive, offline guides and replacement of an installed worker while retaining saves.
- A local HTTP crawl of 263 directory pages found 263 distinct titles, matching canonicals, 439 parseable JSON-LD blocks and no broken local paths among 389 checked. With JavaScript disabled, six representative pages fit at 320 px with images in all three engines.
- The sampled live and local automated accessibility checks reported no violations. A Tamil filter row overflow at 320 px was fixed and checked in all three engines. Some axe contrast checks were inconclusive over imagery. Reduced motion and keyboard paths were tested. Manual screen reader, native Tamil and physical accessibility reviews remain outstanding. No WCAG certification is claimed.
- A one-time in-memory network refresh reported 19 successful resources, 73 event rows, seven reports, one notice and four venue rows. Counts vary. Controlled tests cover duplicate suppression, failures, expiry and schedule changes. A private temporary journal accepted two proposals, rejected a duplicate and recorded separate approval and rejection decisions.
- Across two link passes, 198 of 211 current catalog and calendar URLs returned HTTP 200 at least once. The second pass alone deferred or could not confirm 52, including a Metro timeout. A broken Victoria Public Hall PDF was replaced. No remaining 404 or 410 was observed. The 13 still unconfirmed include MTC, Southern Railway, DGLL, Connemara, Snake Park, CMDA, three Mapcarta links, the railway archive, ICF, DakshinaChitra ticketing and the book fair programme. HTTP checks do not verify content.

## Partial coverage and editorial decisions

- Area counts include corridors, single landmarks and suburbs. There are 18 dedicated introductions. Other pages draw on a local story and 33 areas have only one catalog entry. Manali, Pudupet, Mogappair, Valasaravakkam, Thoraipakkam, Sholinganallur, Poonamallee and Kelambakkam still need material. Parry’s and Sowcarpet appear under George Town. Zones aid browsing. There are no surveyed neighbourhood boundaries.
- Admission caps exclude unknown amounts from suggestions. Only two static adult admission amounts (one free) and one wheelchair-provision record support those filters. A ramp or dedicated toilet does not establish a step-free journey. Museum and DakshinaChitra hours conflict across sources. The aquarium has conflicting weekday information. Confirm holiday changes, access and restrictions. Water, sensory conditions, stroller access, accessible toilet dimensions and parking are largely unknown.
- Suggested order uses a proximity heuristic and available route estimates. The street graphs do not cover all pins. There is no live traffic, validated cycling network, exhaustive bus-stop or fare dataset, or live vehicle tracking. Weather informs the visitor. It does not automatically reroute the day. Stop links omit dates and form choices.
- The 48 records without licensed gallery assets remain text-only. This release adds no archival map sheets or fabricated imagery. Community handoff requires an agreed delivery channel and an editor. No public inbox, hosted moderation service or automatic publication was added.
- Pulicat and Nanmangalam were withheld pending safe public access and conservation review. Retteri and Ambattur lakes need reliable public viewpoints. Armenian Street, Kothawal Chavadi and Moore Market need distinct verified pins. No new factory or production-floor entry is implied. ICF and the Periyar science campus are represented via existing museum and planetarium records. Restricted or sensitive locations including Broken Bridge, Ennore Creek, Amir Mahal and Korattur Lake are context pins excluded from suggested visits.
- Candidate lookup keys for Annai Velankanni Church, Thiruvanmiyur Beach, Ramakrishna Math, Wallajah Mosque, Phoenix Marketcity, Luz Church, Tiger Cave and Higginbothams were left unpublished pending verification or identity review. Koyambedu market is maintained separately to prevent duplication.

See [data contracts](ARCHITECTURE.md#expansion-data-contracts), [review instructions](REVIEW.md), [sources and review intervals](DATA_SOURCES.md) and [earlier workspace notes](CHANGES.md). The production build is local. No release was deployed.
