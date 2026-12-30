# Image, visitor access and link review · 29 December 2026

## Transport photographs · 30 December 2026

Each of the 105 rail stations and eight corridors has its own image. The [rail image lookup](../src/transit/images.js) uses the station code or corridor ID. The gallery has 113 entries. Individual train numbers show schedules and stops without borrowing a corridor cover.

| Rail coverage | Count | What the visitor sees |
| --- | ---: | --- |
| Station photographs | 82 | Identifiable station, platform, train at the station or station sign |
| During construction | 1 | The 2012 photograph of Mundakakanni Amman Koil with its construction label |
| Satellite views | 22 | A separately cropped overhead view for each station with a ring around its approximate location |
| Corridor photographs | 8 | Separate photographs of the route, trains or stations along it |

Use **Rail → Stations → Station photos only** to limit the results and gallery to the first group. Photos are dated records. They cannot establish current accessibility or service. MTC route and stop screens, the bus map and bus stop lookup are text-only. The separate editorial articles about terminals retain their place photography.

The [transport register](../data/transit-photos.json) adds 65 Wikimedia Commons photographs, one [Tirumalpur photograph by B V Ashok](https://www.flickr.com/photos/belurashok/15606219716/) and 22 Sentinel-2 views to 25 existing editorial pictures. The photographs include 50 CC BY-SA, 13 CC BY and three CC0 files. See the [asset manifest](../data/assets.json) for changes and checksums and [data sources](DATA_SOURCES.md#suburban-rail-mrts-and-mtc) for satellite credits and processing.

### Remaining station photographs

Replace the construction image at MKAK and satellite views at PALR, WJ, PYV, VB, RDY, TKO, GWYR, MJR, APB, KVP, ELR, AKM, HC, NEC, SVR, KBT, TO, PLMG, MSU, MAF, SPAM and EGT when a licensed ground photograph can be verified. Check the place, side of the station, photographer, original source and licence. Keep the stable ID, add English and Tamil captions, remove obsolete context and raster metadata and regenerate both WebPs.

The 88 dedicated rail thumbnails use 1,375,542 bytes in the offline cache. Run `node scripts/manifest.mjs`, `npm run check` and `node tests/transit.mjs` after changes. The [transport tests](../tests/transit.test.mjs) check assignments, coordinates, attribution and distinct image hashes for both sizes.

## What each place image represents

All 194 records now have a local WebP image, a separate 480 px thumbnail, English and Tamil descriptions, and an entry in [the asset register](../data/assets.json). The 193 Commons files include 185 CC BY or CC BY-SA works, five CC0 works and three public-domain works. The existing labelled Burma Bazaar illustration completes the gallery. Four bilingual station diagrams are separate supplementary images under station details. Keep that illustration out of photographic evidence.

The 33 new photographs include 12 views of the destination or one of its features and 21 related subjects. The [source register](../data/field-photos.json) records each new file, author, rights link, acquisition date, file checksum and intended use. The [published descriptions](../src/catalog/field-photos.json) identify the subject. Context labels appear in the gallery, listings, stories and HTML pages. The structured Place image field excludes these examples and illustrations.

| Places still needing a verified site or exact branch photo | Current subject |
| --- | --- |
| Karayanchavadi Metro | [Phase II train at Poonamallee depot](https://commons.wikimedia.org/wiki/File:Chennai_Metro_Phase2_trainset.jpg) |
| Kumananchavadi Metro | [Inside a Chennai Metro carriage](https://commons.wikimedia.org/wiki/File:Chennai_Metro_Interior_1.jpg) |
| Kattupakkam Metro | [Train crossing near Kathipara](https://commons.wikimedia.org/wiki/File:Chennai_metro_train_crossing_near_Kathipara_junction.jpg) |
| Iyyapanthangal Metro | [Train arriving at Porur Bypass](https://commons.wikimedia.org/wiki/File:Chennai_Metro_train_arriving_at_Porur_Bypass_station.jpg) |
| Little Mount, Chandraprabhu Jain Temple, Langs Garden Park, Ega Cinemas, Sri Sai Nagar Park, Kelambakkam and Sholinganallur bus points | Surroundings or a related area view. The precise identity of the photographed Mint Street shrine is unconfirmed. |
| Rayar’s Mess, Ratna Cafe, Hotel Pandia’s, Kakada Ramprasad | Example dishes. The jalebi photograph is from the Phoenix Mall branch. |
| Manali, Mogappair West and Poonamallee bus termini | Different MTC bus views |
| AVM Heritage Museum | AVM studio grounds |
| Roja Muthiah Research Library | Portrait of the collector |
| Agatheeswarar and Velveeswarar Temple | Lighting a traditional brass lamp |

The word “context” in image metadata describes the photograph. The visit planner’s context-only designation separately identifies points where public access is unconfirmed. Review these independently. For replacements, verify the branch, the creator, the licence and any required credit on the file page. Preserve unknown capture dates as null. Review both sizes and both language descriptions before updating the manifest.

## Metro visibility checks

The Metro gallery, line guide, nearby stations and trip stops use local thumbnails. The active map card loads its image immediately. The earlier mobile styles hid previews on narrow or short screens even when the file was cached. The [catalog suite](../tests/catalog.mjs) cycles through every Metro stop offline in both languages and checks that the decoded thumbnail is visible at its screen position. [Layout checks](../tests/extended.mjs) cover phone portrait, landscape and planner stops. The four network photographs above are labelled in both languages. The line diagrams have their own paths, so rerunning the diagram generator preserves the photographs.

## Physical access

The [CMRL station pages](../src/catalog/station-pages.json) list a street-level lift for 51 stations. The [reviewed extract](../src/catalog/station-access.json) identifies a lift entrance at 47 and a parking entrance at 38. The two lists are independent. A blank list means no usable entrance label was found. The two stations with specific restroom information are covered by separate evidence in [visitor data](../src/catalog/visits.js). The [network access guide](https://chennaimetrorail.org/facilities-for-differently-abled-people/) describes design features. Check outages, crossings and the connection to the right platform with CMRL before travelling.

Run `node scripts/data/station-access.mjs` to stage a fresh copy in `.cache/station-access.json`. To process a reviewed local snapshot, supply the directory of HTML files named after stable station IDs as the first argument. Review the dates and rows against the individual linked pages before replacing the published extract. Check for changed page layouts, ambiguous dashes and different street, concourse and platform levels.

- [Express Avenue guest services](https://expressavenue.in/ea-services.html) advertises wheelchair reservations. Contact the venue to confirm availability. The Anna Centenary Library and Express Avenue are the two places included by the wheelchair provision filter.
- [Accessible Chennai’s beach updates](https://accessiblechennai.wordpress.com/beach-access/) distinguish the Marina boardwalk from the Blue Flag section and report December maintenance at Elliot’s Beach. [Reporting on the Marina rebuild](https://www.newindianexpress.com/cities/chennai/2026/Oct/21/gcc-floats-rs-44-cr-tender-to-rebuild-marina-beach-ramp) provides background. Recheck both beaches for reopening and equipment availability. Neither is included in the wheelchair filter.

## Link review

The [reference checker](../scripts/check-links.mjs) covers the app’s catalog, visitor and selected programme references. Of 248 URLs, 215 returned HTTP 200. No request returned 404 or 410. The checker respects robots restrictions and defers other URLs on the same origin after a connection failure. [Tiger Cave](https://www.incredibleindia.gov.in/en/tamil-nadu/mamallapuram/tiger-cave) and [DakshinaChitra](https://dakshinachitra.net/visit/) now point to working visitor pages. Confirm conflicting opening hours with the venue.

The 33 remaining URLs have a separate evidence trail. A matching publication, index entry or map record cannot establish that the exact link will load for a reader. Repeat checks before relying on current services.

| Automated outcome | References and review scope |
| --- | --- |
| 17 disallowed OpenStreetMap pages | The [regional extract check](../scripts/data/verify-extract.mjs) matched all 17 IDs and points to within one metre. The [place table](DATA_SOURCES.md#expansion-sources-and-review-register) links each feature. This checks data consistency only. |
| 3 Mapcarta pages, including two deferred | The indexed map entries match [Koyambedu market](https://mapcarta.com/W1021334105), [AVM Heritage Museum](https://mapcarta.com/W27434308) and the [Mint Street Jain temple](https://mapcarta.com/W1174747043). Use the published coordinates as approximate points. |
| 4 invalid robots responses | Located the published references for [Southern Railway](https://sr.indianrailways.gov.in/offerings/schemes-and-services/preview/757), [railway opening archive](https://swr.indianrailways.gov.in/uploads/files/1600160163987-Formal%20opening%20of%20Madras%20Railway.pdf), [ICF](https://icf.indianrailways.gov.in/ministry/about-us) and [Chennai Book Fair](https://www.chennaibookfair.com/events). |
| 5 missing robots responses or deferred checks | Found publisher pages or indexed details for [Connemara Library](https://culture.gov.in/offering/grantee-bodies/connemara-public-library-cpl-chennai), [Snake Park](https://chennaisnakepark.in/), [park background](https://chennaisnakepark.in/about/), [Basilica timings](https://annaivailankannibasilicachennai.com/mass-timings) and [Tamil Nadu Police Museum](https://tnpolicemuseumchennai.com/visit-museum/). |
| 4 connection failures or timeouts | Found published references for [MTC timetable search](https://mtcbus.tn.gov.in/Home/bustimingsearch), [DGLL lighthouse](https://www.dgll.nic.in/DGLL-light-house-location/about-chennai/chennai-lighthouse), [CMDA market document](https://cmdachennai.gov.in/pdfs/mmc.pdf) and [Express Avenue services](https://expressavenue.in/ea-services.html). |
