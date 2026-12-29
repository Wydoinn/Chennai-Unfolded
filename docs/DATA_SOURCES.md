# Data sources and attribution

[Chennai Unfolded](../README.md) includes its place catalog, maps, route graphs and media in the checkout. The Node server refreshes city updates independently of visitors. The [architecture guide](ARCHITECTURE.md#live-data) explains how updates expire and how to host the calendar.

## Live publishers

The [city information inventory](CITY_UPDATES.md) lists every active source, reuse decision, refresh interval, expiry rule and link-only directory. It covers organizer announcements, festivals, neighbourhood events, museum access, civic news and passenger updates.

- [CMRL announcements](https://chennaimetrorail.org/press-release/) provide dated passenger information. Consult the [timetable](https://chennaimetrorail.org/time-table/) and [journey planner](https://travelplanner.chennaimetrorail.org/) for travel details.
- [Open-Meteo](https://open-meteo.com/en/terms) supplies model weather and air-quality estimates for a fixed Chennai coordinate. Respect provider usage limits and attribution. Set `VITE_WEATHER=off` when the free service terms do not cover your deployment.

### Publication and refresh

Live displays publisher data on a schedule. Weather and air quality use a fixed Chennai location. The Metro panel shows dated operator announcements. The guide does not track the position of individual trains. The [refresh rules](ARCHITECTURE.md#live-data) describe cache lifetimes and reconnection behavior.

The server health check runs independently of the publishers. Follow the [production probes](PRODUCTION.md#verify-the-running-service) to test calendar delivery and the browser feeds separately. To disable the weather provider while keeping the other updates, build with `VITE_WEATHER=off` and `VITE_UPDATES=on`.

## Visitor data and external requests

- The browser saves bookmarks, plans, language and preferences locally. Place and itinerary links encode IDs in the URL. The hosting provider can receive these URLs with ordinary requests.
- The optional location control uses browser permission and compares positions with local place coordinates. A visitor who opens directions follows a link to Google Maps with the selected stops.
- The interactive map requests vector tiles and fonts from [OpenFreeMap](https://openfreemap.org/). Tile requests depend on the visible area. Open-Meteo requests use a fixed Chennai coordinate.
- The Node publisher service retrieves the same fixed public indexes for every visitor. Search text and personal plans stay out of publisher requests. Clicking a source link opens the publisher's own website.

## Place catalog

The catalog contains 177 records, comprising 126 non-Metro entries (including rail and context pins) and 51 Metro stations. There are 48 text-only entries. Its 129 gallery entries include 124 photographs, four bilingual station diagrams and one labeled illustration. The archive photographs and city film have separate credits.

| Source | Purpose |
| --- | --- |
| [Places](../data/places.txt) and [stations](../data/metro.txt) | Names, Tamil translations and lookup keys for the importer |
| [Catalog records](../src/catalog/places.json) | Stable IDs, geographical coordinates and Wikidata references |
| [Photo selection](../data/photos.txt) and [import records](../data/photo-import.json) | Reviewed Wikimedia files, licenses and checksums |
| [Asset manifest](../data/assets.json) | File hashes, credits and adaptations for distributed assets |
| [Visitor information](../src/catalog/visits.js) | Persistent venue verification links. Dynamic details include per-source timestamps. |

## Metro network

The catalog was reviewed on 13 December 2026 against the [CMRL timetable](https://chennaimetrorail.org/wp-content/uploads/2026/11/First-and-last-train-timings_terminal_w.e.f.-24.11.2026.pdf), [Yellow Line directory](https://chennaimetrorail.org/phase-one/yellow-line/) and [CMRL newsletter](https://chennaimetrorail.org/wp-content/uploads/2026/11/Sep-Oct-2026-Newsletter-Final.pdf). The Blue, Green and Yellow lines serve 51 unique stations in the guide. The Yellow service adds ten unique stations and shares Vadapalani with Green. The six intermediate stops recorded as unfinished at that review between Porur Junction and Vadapalani are [excluded from passenger routes](https://timesofindia.indiatimes.com/city/chennai/six-metro-stations-between-vadapalani-and-porur-may-open-only-by-mid-2027/articleshow/136036036.cms).

[CMRL’s Phase II map](https://chennaimetrorail.org/wp-content/uploads/2025/03/Phase-II-Map-Updated-Map-PHASE-2.pdf) and [project status](https://chennaimetrorail.org/project-status-2/) inform the construction guide. Planned station names can change. The [three proposed extensions](https://www.newindianexpress.com/cities/chennai/2026/Dec/10/chennai-metro-phase-iii-cost-pared-by-rs-1150-crore) reflect reporting on 10 December 2026. Use the official timetable for service hours.

Each station links to its CMRL entrance page and Wikidata item. Yellow Line pins use approximate coordinates from Wikidata and English Wikipedia station pages. Six of the ten additional Yellow Line stations use photographs by TamizhanEditor under CC BY-SA 4.0. The other four use [original station diagrams](ARTWORK.md#thumbnails-diagrams-and-icons).

The station order in `data/metro.txt` supplies stable numeric keys to [line definitions](../src/catalog/lines.js). Append stations without renumbering existing entries. The operating lines share Central, Alandur and Vadapalani as interchanges. Keep [future corridors](../src/catalog/network.js) separate from passenger routes until CMRL confirms service.

## Maps, history and licenses

Preserve the notices in `public/`, the application credits and the [routing data attribution](../public/routes/README.txt). The street graphs derive from Overture Maps and OpenStreetMap data. Online map attribution also covers OpenFreeMap and OpenMapTiles.

The [road graph metadata](../data/streets.json) records the Overture release, bounding box and checksums. Each graph connects 127 catalog pins. The Guindy and zoo records use straight-line estimates when road access cannot be established. The [historical alignment](../data/alignment.json) uses nine reference points. It is approximate.

The [1905 Central Station photograph](../data/archive.json) is credited to *India Illustrated*, courtesy of Special Collections, University of Houston Libraries. The [1914 Madras map](../data/historical-map.json) is by Wagner & Debes. Both records include the original source links.

The lighthouse timeline uses the [Directorate General of Lighthouses and Lightships](https://www.dgll.nic.in/DGLL-light-house-location/about-chennai/chennai-lighthouse) and an [undated archival postcard](https://commons.wikimedia.org/wiki/File:High_Court_And_Old_Lighthouse_-_Madras,_KITLV_1403021.tiff). The stone column began service in 1844. In 1894 the light moved to the High Court dome on the same grounds. The year labels describe the lights. The archival postcard was made later.

The local Latin fonts use [Inter](https://github.com/rsms/inter) and [Source Serif 4](https://github.com/adobe-fonts/source-serif) from Fontsource Variable 5.3.2. The Tamil face is Noto Sans Tamil. Include their OFL files when distributing the fonts.

## Distribution notices

Keep the source links, attribution text and license files with the material they describe. See the [project license](../LICENSE) for the application code. Bundled materials have their own notices.

| Material | Record or notice |
| --- | --- |
| Browser code and icons | [Three.js](../public/three-license.txt), [MapLibre GL JS](../public/maplibre-license.txt), [Lucide](../public/lucide-license.txt) |
| Fonts and masters | [Inter](../public/fonts/inter-license.txt), [Source Serif 4](../public/fonts/source-serif-4-license.txt), [Noto Sans Tamil](../public/fonts/noto-sans-tamil-license.txt) |
| Gallery, historical images and film | [Per-file creator, source, changes and license](../data/assets.json), [film photographs](../src/cinema/film-photos.json) and the in-app **Sources & credits** panel |
| Maps and routes | [ODbL attribution and database format](../public/routes/README.txt), [street metadata](../data/streets.json) and [historical alignment](../data/alignment.json) |
| Illustrations | [Artwork workflow](ARTWORK.md) and [print inventory](PRINTS.md) |
| Server and developer dependencies | Versions and license metadata in the [lockfile](../package-lock.json). The installed packages include their own notices. |

A release should contain no archived publisher pages, imported working files or last-good city snapshots. Review provider terms and any rights associated with new material before distributing it.

## Optional maintenance

The checked-in source records and published assets are sufficient for a clean build. The following workflows change the bundled catalog or assets. They are independent of Live updates. Run them from the repository root with a backup of the files you intend to replace.

### Places and photographs

Set `WIKI_CONTACT` in the shell to identify your importer. The scripts use `.cache/` for staged files. Set `REFRESH=1` to bypass cached Wikimedia API responses. Photo conversion requires `cwebp`.

1. Run `node scripts/data/discover.mjs` to stage place identities and coordinates.
2. Run `node scripts/data/photos.mjs` to review image metadata, authors and usage terms.
3. Run `node scripts/data/photos.mjs --download` for the selected files. Review the images before continuing.
4. Run `node scripts/data/catalog.mjs` to verify the staged data. Add `--publish-local` only when ready to replace local records and images.
5. Refresh thumbnails using the [media workflow](ARTWORK.md). Review the source metadata before running `node scripts/manifest.mjs` and `npm run check`.

### Route graphs and historical layers

- [streets.py](../scripts/data/streets.py) expects the Overture transportation segment extract at `.cache/roads.parquet`. Use the release and bounding box in the road metadata. The script needs NumPy, PyArrow, SciPy and Shapely. It stages `walk.json.gz`, `drive.json.gz` and `streets.json` in `.cache/`. The application reads the two gzip files as `public/routes/walk.bin` and `public/routes/drive.bin`. Update `data/streets.json` with them.
- [alignment.py](../scripts/data/alignment.py) checks the road input hash and historical scan record. Review the staged `madras.bin` and `alignment.json` together before replacing the copies in `public/routes/` and `data/`.
- [archive.mjs](../scripts/data/archive.mjs) and [historical-map.mjs](../scripts/data/historical-map.mjs) stage the Central Station image and the map scan. Both support `--publish-local` after review.

Run `npm run check` followed by `npm run qa` to verify connectivity, map navigation and historical overlays.

## North Chennai additions (checked 28 December 2026)

Text-only records: no licensed photograph yet, and no street-route coverage until the road graphs are rebuilt. Opening hours, fees and accessibility are unverified. Tamil names and text need a native review.

| Place | Coordinates source |
| --- | --- |
| Thyagaraja Temple, Tiruvottiyur | https://en.wikipedia.com/wiki/Thiruvotriyur_Temple |
| Kalikambal Temple | https://en.wikipedia.org/wiki/Kalikambal_Temple |
| St Mary's Co-Cathedral | https://en.wikipedia.com/wiki/St_Mary%27s_Co-Cathedral |
| Kasimedu Fishing Harbour | https://stationeryprinting.tn.gov.in/gazette/2015/29-II-2.pdf |
| Ennore Creek | https://en.wikipedia.org/wiki/Ennore_Creek |
| Ennore Railway Station | https://en.wikipedia.com/wiki/Ennore_railway_station |

## Opening hours

Stored in `src/catalog/visits.js`. Government Museum, Egmore: https://govtmuseumchennai.org/ (read through search on 28 December 2026). The ticketing subdomain still lists 9:30 am to 5 pm; confirm with the museum and recheck every few months.

Checked 29 December 2026: Madras Crocodile Bank (https://madrascrocodilebank.org/visit_us) and DakshinaChitra (its ticket payment page, https://pages.razorpay.com/dakshinachitraEntryTicket).

## Expansion sources and review register

Reviewed on 29 December 2026. Each row records the published point in longitude, latitude order. A point may identify a building, compound, market block, station or landscape. Do not route to a gate on this evidence alone. “Reference reviewed” means desk research. Public access, today's operating status, holiday exceptions and the accessibility of approaches need separate confirmation. The restaurant entries are directory records. Their presence does not imply endorsement, a current menu or a quality assessment.

The [additional records](../src/catalog/fieldwork.js) join the [catalog](../src/catalog/content.js) independently of the Wikimedia importer. The place lookup file contains candidates, including unpublished records. Verify identities, aliases, duplicate coordinates, neighbourhoods and scope against the assembled catalog before publishing a staged replacement. Preserve the six earlier hand-entered records without Wikidata IDs. Do not import a second copy if an ID or subject already exists.

| Place | Area | Longitude, latitude | Evidence |
| --- | --- | --- | --- |
| Madhavaram Botanical Garden | Madhavaram | 80.242935, 13.149122 | [Location](https://en.wikipedia.org/wiki/Madhavaram_Botanical_Garden) · [Reference](https://www.newindianexpress.com/amp/story/cities/chennai/2026/Jun/02/slices-of-nature-in-chennai) |
| Anderson Church | George Town | 80.28833, 13.08861 | [Location](https://en.wikipedia.org/wiki/Anderson_Church,_Chennai) · [Reference](https://en.wikipedia.org/wiki/Anderson_Church%2C_Chennai) |
| Gangadeeswarar Temple | Purasawalkam | 80.254325, 13.084645 | [Location](https://en.wikipedia.org/wiki/Purasawalkam_Gangadeeswarar_Temple) · [Reference](https://hrce.tn.gov.in/hrcehome/index_temple.php?action=pooja_info&tid=232) |
| Amir Mahal | Royapettah | 80.268533, 13.056551 | [Location and reference](https://en.wikipedia.org/wiki/Amir_Mahal) |
| Little Mount · St Thomas Cave | Little Mount | 80.22722, 13.01667 | [Location](https://en.wikipedia.org/wiki/Little_Mount,_Chennai) · [Reference](https://www.newindianexpress.com/amp/story/cities/chennai/2026/Jun/02/slices-of-nature-in-chennai) |
| Madras War Cemetery | Nandambakkam | 80.1944, 13.0143 | [Location](https://en.wikipedia.org/wiki/Madras_War_Cemetery) · [Reference](https://www.incredibleindia.gov.in/en/tamil-nadu/chennai/madras-war-cemetery) |
| Koyambedu Wholesale Market | Koyambedu | 80.19324, 13.07041 | [Location](https://mapcarta.com/W1021334105) · [Reference](https://cmdachennai.gov.in/pdfs/mmc.pdf) |
| AVM Heritage Museum | Vadapalani | 80.20496, 13.0464 | [Location](https://mapcarta.com/W27434308) · [Reference](https://www.avm.in/avm-heritage-museum) |
| Korattur Lake | Korattur | 80.18047, 13.1233 | [Location and reference](https://en.wikipedia.org/wiki/Korattur_Lake) |
| Roja Muthiah Research Library | Taramani | 80.248464, 12.997841 | [Location](https://en.wikipedia.org/wiki/Roja_Muthiah_Research_Library) · [Reference](https://rmrl.in/en/visit) |
| VGP Marine Kingdom | Injambakkam | 80.2508, 12.9123 | [Location](https://en.wikipedia.org/wiki/Marine_Kingdom) · [Reference](https://vgpmarinekingdom.in/contact/) |
| Kodambakkam Railway Station | Kodambakkam | 80.2307, 13.052 | [Location](https://en.wikipedia.org/wiki/Kodambakkam_railway_station) · [Reference](https://sr.indianrailways.gov.in/offerings/schemes-and-services/preview/757) |
| Washermanpet Railway Station | Washermanpet | 80.28194, 13.10861 | [Location](https://en.wikipedia.org/wiki/Washermanpet_railway_station) · [Reference](https://sr.indianrailways.gov.in/offerings/schemes-and-services/preview/757) |
| Perungudi MRTS | Perungudi | 80.231448, 12.975348 | [Location](https://en.wikipedia.org/wiki/Perungudi_railway_station) · [Reference](https://sr.indianrailways.gov.in/offerings/schemes-and-services/preview/757) |
| Thiruvanmiyur MRTS | Taramani | 80.251393, 12.989441 | [Location](https://en.wikipedia.org/wiki/Thiruvanmiyur_railway_station) · [Reference](https://sr.indianrailways.gov.in/offerings/schemes-and-services/preview/757) |
| Indira Nagar MRTS | Taramani | 80.249596, 12.996456 | [Location](https://en.wikipedia.org/wiki/Indira_Nagar_railway_station) · [Reference](https://sr.indianrailways.gov.in/offerings/schemes-and-services/preview/757) |
| Chennai Fort Railway Station | George Town | 80.28259, 13.08319 | [Location](https://en.wikipedia.org/wiki/Chennai_Fort_railway_station) · [Reference](https://sr.indianrailways.gov.in/offerings/schemes-and-services/preview/757) |
| Chepauk MRTS | Chepauk | 80.280592, 13.06214 | [Location](https://en.wikipedia.org/wiki/Chepauk_railway_station) · [Reference](https://sr.indianrailways.gov.in/offerings/schemes-and-services/preview/757) |
| Vyasarpadi Jeeva Railway Station | Vyasarpadi | 80.2575, 13.10889 | [Location](https://en.wikipedia.org/wiki/Vyasarpadi_Jeeva_railway_station) · [Reference](https://sr.indianrailways.gov.in/offerings/schemes-and-services/preview/757) |
| Tondiarpet Railway Station | Tondiarpet | 80.2814769, 13.1268328 | [Location](https://en.wikipedia.org/wiki/Tondiarpet_railway_station) · [Reference](https://sr.indianrailways.gov.in/offerings/schemes-and-services/preview/757) |
| Perambur Railway Station | Perambur | 80.244806, 13.107701 | [Location](https://en.wikipedia.org/wiki/Perambur_railway_station) · [Reference](https://sr.indianrailways.gov.in/offerings/schemes-and-services/preview/757) |
| Ambattur Railway Station | Ambattur | 80.152524, 13.114342 | [Location](https://en.wikipedia.org/wiki/Ambattur_railway_station) · [Reference](https://sr.indianrailways.gov.in/offerings/schemes-and-services/preview/757) |
| Avadi Railway Station | Avadi | 80.1016, 13.1182 | [Location](https://en.wikipedia.org/wiki/Avadi_railway_station) · [Reference](https://sr.indianrailways.gov.in/offerings/schemes-and-services/preview/757) |
| Pallavaram Railway Station | Pallavaram | 80.15194, 12.96722 | [Location](https://en.wikipedia.org/wiki/Pallavaram_railway_station) · [Reference](https://sr.indianrailways.gov.in/offerings/schemes-and-services/preview/757) |
| Chromepet Railway Station | Chromepet | 80.14056, 12.95083 | [Location](https://en.wikipedia.org/wiki/Chromepet_railway_station) · [Reference](https://sr.indianrailways.gov.in/offerings/schemes-and-services/preview/757) |
| Saidapet Railway Station | Saidapet | 80.224183, 13.02415 | [Location](https://en.wikipedia.org/wiki/Saidapet_railway_station) · [Reference](https://sr.indianrailways.gov.in/offerings/schemes-and-services/preview/757) |
| Velachery MRTS | Velachery | 80.218965, 12.967387 | [Location](https://en.wikipedia.org/wiki/Velachery_railway_station) · [Reference](https://sr.indianrailways.gov.in/offerings/schemes-and-services/preview/757) |
| Thirumayilai MRTS | Mylapore | 80.267181, 13.035047 | [Location](https://en.wikipedia.org/wiki/Thirumayilai_railway_station) · [Reference](https://sr.indianrailways.gov.in/offerings/schemes-and-services/preview/757) |
| Chintadripet MRTS | Chintadripet | 80.273846, 13.073759 | [Location](https://en.wikipedia.org/wiki/Chintadripet_railway_station) · [Reference](https://sr.indianrailways.gov.in/offerings/schemes-and-services/preview/757) |
| Light House MRTS | Triplicane | 80.276821, 13.045167 | [Location](https://en.wikipedia.org/wiki/Light_House_railway_station) · [Reference](https://sr.indianrailways.gov.in/offerings/schemes-and-services/preview/757) |
| Sathyam Cinemas | Royapettah | 80.257962, 13.0554181 | [Location](https://opencorpdata.com/place/ChIJK6mx8T5mUjoRK0Hd6J-2lmw) · [Reference](https://www.district.in/movies/pvr-sathyam-royapettah-CD1022244) |
| Chandraprabhu Jain Temple | George Town | 80.27954, 13.0921 | [Location](https://mapcarta.com/W1174747043) · [Reference](https://jainstavan.in/temple/shri-chandraprabhu-bhagwan-shwetamber-jain-naya-mandir-142-mint-street-sowcarpet-george-town-chennai) |
| Rayar’s Mess | Mylapore | 80.272685, 13.035578 | [Location and reference](https://www.district.in/dining/chennai/rayars-mess-mylapore) |
| Ratna Cafe | Triplicane | 80.27401769, 13.05870482 | [Location and reference](https://www.district.in/dining/chennai/ratna-cafe-triplicane) |
| Kakada Ramprasad | George Town | 80.2789895609, 13.0903027969 | [Location and reference](https://www.district.in/dining/chennai/kakada-ramprasad-sowcarpet) |
| Buhari | Anna Salai | 80.268371366, 13.0661770463 | [Location and reference](https://www.district.in/dining/chennai/buhari-triplicane) |
| Hotel Pandia’s | Royapuram | 80.2911265567, 13.1076828859 | [Location and reference](https://www.district.in/dining/chennai/hotel-pandias-royapuram) |
| Jawaharlal Nehru Stadium | Park Town | 80.27167, 13.08556 | [Location](https://en.wikipedia.org/wiki/Jawaharlal_Nehru_Stadium,_Chennai) · [Reference](https://sdat.tn.gov.in/centre-of-excellence) |
| SDAT Tennis Stadium | Nungambakkam | 80.23851, 13.05623 | [Location](https://en.wikipedia.org/wiki/SDAT_Tennis_Stadium) · [Reference](https://sdat.tn.gov.in/centre-of-excellence) |
| Dare House | George Town | 80.2902, 13.0891 | [Location and reference](https://en.wikipedia.org/wiki/Dare_House) |
| Napier Bridge | Marina | 80.2845, 13.0688 | [Location](https://en.wikipedia.org/wiki/Napier_Bridge) · [Reference](https://www.deccanchronicle.com/lifestyle/viral-and-trending/270816/madras-day-madras-through-films.html) |
| Thiru Vi Ka Park | Shenoy Nagar | 80.2251, 13.0786 | [Location](https://en.wikipedia.org/wiki/Thiru_Vi_Ka_Park) · [Reference](https://chennaimetrorail.org/station-information/shenoy-nagar/) |

### Evidence and reuse

- Wikipedia coordinates are secondary references. Article text is subject to [Wikimedia terms](https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use) including CC BY-SA. Wikidata structured data is CC0. Mapcarta links identify OpenStreetMap features. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL. Retain this credit and consult the licence before distributing a derived database.
- District cinema and dining listings, OpenCorpData and Jain Stavan are secondary sources. Recheck the exact branch, spelling, address and pin. No menus, reviews, ratings, directory photos or screenshots are republished. Official sites, news articles and directories retain their rights. Use factual references and original bilingual writing. No new external media was copied. Collection covers reuse credited gallery images.
- See [Southern Railway](https://sr.indianrailways.gov.in/offerings/schemes-and-services/preview/757) for rail schedules and [MTC](https://mtcbus.tn.gov.in/Home/bustimingsearch) for buses. The station layer covers a selection of rail points. Services and interchanges need operator confirmation.
- Historical context uses [the railway opening record](https://swr.indianrailways.gov.in/uploads/files/1600160163987-Formal%20opening%20of%20Madras%20Railway.pdf), [Integral Coach Factory](https://icf.indianrailways.gov.in/ministry/about-us), [AVM](https://www.avm.in/avm-heritage-museum), [Anna Centenary Library](https://www.annacentenarylibrary.org/) and [reporting on Victoria Public Hall](https://www.newindianexpress.com/cities/chennai/2025/Dec/24/victoria-hall-gets-back-its-lost-glory-opened-to-public-in-chennai). The old municipal news PDF returned 404. Area and cinema readings include [Kodambakkam](https://www.sahapedia.org/conversation-prof-venkatesh-chakravarthy-film-studios-chennai-history-and-challenges), [Washermanpet](https://www.dtnext.in/news/chennai/washermanpet-chennais-lanes-of-labour-and-legacy-844406), [On screen in Chennai](https://www.deccanchronicle.com/lifestyle/viral-and-trending/270816/madras-day-madras-through-films.html). Historical film references do not establish rights to visit or shoot there.
- See [district emergency contacts](https://chennai.nic.in/helpline/), [IMD Chennai](https://mausam.imd.gov.in/chennai/), [INCOIS wave alerts](https://incois.gov.in/site/services/hwa.jsp) and [Tamil Nadu](https://www.tn.gov.in/about_tn.php) for local information. [BAPASI](https://www.bapasi.com/) and the [fair programme](https://www.chennaibookfair.com/events) support an editorial calendar item. See [editorial maintenance](CITY_UPDATES.md#editorial-calendar).

### Hours, admission and facilities

Use [visitor data](../src/catalog/visits.js) for the published schedule text, recurring IST intervals, dated facilities and admission amounts. Preserve conflicting evidence as a confirmation warning. A stated ramp, wheelchair or dedicated toilet does not verify a continuous step-free route or room dimensions. Free admission requires explicit evidence. Family, photography, indoor and seasonal picks reflect editorial judgment.

- [Madras Crocodile Bank](https://madrascrocodilebank.org/visit_us)
- [DakshinaChitra](https://pages.razorpay.com/dakshinachitraEntryTicket)
- [Government Museum](https://govtmuseumchennai.org/)
- [Victoria Public Hall](https://gccservices.in/victoriapublichall/visit)
- [Anna Centenary Library](https://www.annacentenarylibrary.org/) · [Anna Centenary Library · facilities 1](https://www.annacentenarylibrary.org/pages/view/for-differently-abled-persons) · [Anna Centenary Library · facilities 2](https://www.annacentenarylibrary.org/pages/view/facilities)
- [AVM Heritage Museum](https://www.avm.in/avm-heritage-museum)
- [Gangadeeswarar Temple](https://hrce.tn.gov.in/hrcehome/index_temple.php?action=pooja_info&tid=232)
- [Madras War Cemetery](https://www.incredibleindia.gov.in/en/tamil-nadu/chennai/madras-war-cemetery)
- [Roja Muthiah Research Library](https://rmrl.in/en/visit)
- [VGP Marine Kingdom](https://vgpmarinekingdom.in/)
- [Little Mount · St Thomas Cave](https://www.newindianexpress.com/amp/story/cities/chennai/2026/Jun/02/slices-of-nature-in-chennai)

### Maintenance intervals

Check urgent notices and imminent programmes daily. Recheck food branches monthly, venue charges, hours and facilities quarterly, and pins, aliases, transport references and historical links every six months or after a reported change. These are editorial targets. Only calendar items and live snapshots expire automatically. Preserve uncertainty until the relevant operator confirms a change. Seek Tamil editorial review and first-hand access checks before strengthening a claim.

Run `node scripts/check-links.mjs` when online for an optional HEAD pass on the checked-in catalog, venue and event references. Respect publisher restrictions. A failed robots check, timeout, HTTP refusal or deferred origin needs human review. A 200 response alone cannot verify content. Never point this checker at submissions. Run `npm run check` and `npm run qa` after editing.
