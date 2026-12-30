# Data sources and attribution

[Chennai Unfolded](../README.md) includes its place catalog, maps, route graphs and media in the checkout. The Node server refreshes city updates independently of visitors. The [architecture guide](ARCHITECTURE.md#live-data) explains how updates expire and how to host the calendar.

## Live publishers

The [city information inventory](CITY_UPDATES.md) lists every active source, reuse decision, refresh interval, expiry rule and link-only directory. It covers organizer announcements, festivals, neighbourhood events, museum access, civic news and passenger updates.

- [CMRL announcements](https://chennaimetrorail.org/press-release/) provide dated passenger information. Consult the [timetable](https://chennaimetrorail.org/time-table/) and [journey planner](https://travelplanner.chennaimetrorail.org/) for travel details.
- [Open-Meteo](https://open-meteo.com/en/terms) supplies [model weather including daily maximum precipitation probability](https://open-meteo.com/en/docs) and air-quality estimates for a fixed Chennai coordinate. Respect provider usage limits and attribution. Set `VITE_WEATHER=off` when the free service terms do not cover your deployment.

### Publication and refresh

Live displays publisher data on a schedule. Weather and air quality use a fixed Chennai location. The Metro panel shows dated operator announcements. The guide does not track the position of individual trains. The [refresh rules](ARCHITECTURE.md#live-data) describe cache lifetimes and reconnection behavior.

The server health check runs independently of the publishers. Follow the [production probes](PRODUCTION.md#verify-the-running-service) to test calendar delivery and the browser feeds separately. To disable the weather provider while keeping the other updates, build with `VITE_WEATHER=off` and `VITE_UPDATES=on`.

## Visitor data and external requests

- The browser saves bookmarks, plans, language and preferences locally. Place and itinerary links encode IDs in the URL. The hosting provider can receive these URLs with ordinary requests.
- The optional location control uses browser permission and compares positions with local place coordinates. A visitor who opens directions follows a link to Google Maps with the selected stops.
- The interactive map requests vector tiles and fonts from [OpenFreeMap](https://openfreemap.org/). Tile requests depend on the visible area. Open-Meteo requests use a fixed Chennai coordinate.
- The Node publisher service retrieves the same fixed public indexes for every visitor. Search text and personal plans stay out of publisher requests. Clicking a source link opens the publisher's own website.

## Place catalog

The catalog contains 194 records, comprising 143 non-Metro entries (including rail and context pins) and 51 Metro stations. The gallery covers every record with 193 Commons photographs and one labelled illustration. The [imagery and access register](IMAGERY.md) lists the 21 contextual images, facility evidence and outstanding link checks. The archive photographs and city film have separate credits.

| Source | Purpose |
| --- | --- |
| [Places](../data/places.txt) and [stations](../data/metro.txt) | Names, Tamil translations and lookup keys for the importer |
| [Catalog records](../src/catalog/places.json) | Stable IDs, geographical coordinates and Wikidata references |
| [Photo selection](../data/photos.txt) and [import records](../data/photo-import.json) | Reviewed Wikimedia files, licenses and checksums |
| [Asset manifest](../data/assets.json) | File hashes, credits and adaptations for distributed assets |
| [Visitor information](../src/catalog/visits.js) | Persistent venue verification links. Dynamic details include per-source timestamps. |

## Suburban rail, MRTS and MTC

See the [transport register](TRANSIT.md) for reviewed GTFS dates, missing calls, fare coverage, map geometry and reproducible imports. Reclaim Chennai, Chennai One, Southern Railway, MTC, CUMTA (Government Open Data Licence – India) and © OpenStreetMap contributors are credited in the [ODbL download notice](../public/routes/README.txt).

The [MTC public route list](https://mtcbus.tn.gov.in/Home/routewiseinfo) was compared with the timetable on 30 December 2026. The [operator profile](https://mtcbus.tn.gov.in/Home/about) and [performance report](https://mtcbus.tn.gov.in/Home/performance) distinguish routes, services and fleet. MTC reserves rights in its website. Only route identifiers, comparison results and review metadata are kept. No site HTML is redistributed. The [review script](../scripts/data/mtc-review.mjs) reads a locally saved selector and excludes prompts. Repeat the comparison after any feed change and verify the nine unmatched routes before adding any schedules. See the [audit and refresh steps](TRANSIT.md#bus-directory-review--30-december-2026).

The [rail imagery register](../data/transit-photos.json) records the originals and reuse terms for station and corridor photographs. New ground views include [Pattabiram Military Siding by Amulpal](https://commons.wikimedia.org/wiki/File:Pattabiram_Military_Siding_Station.jpg) under CC BY 4.0 and [MSB - TMLP EMU by B V Ashok](https://www.flickr.com/photos/belurashok/15606219716/) under CC BY 2.0. Check the station sign or photographer's description and the individual file licence before adding any replacement.

Contains modified Copernicus Sentinel data 2026. The 22 overhead views use the 5 March 2026 Sentinel-2C Level-2A true-colour rasters [44PLV](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2C_44PLV_20260305_0_L2A) and [44PMV](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2C_44PMV_20260305_0_L2A) from Earth Search, under the [Copernicus Sentinel data licence](https://cds.climate.copernicus.eu/licences/ec-sentinel). Each `geo` record includes the scene, centre in longitude and latitude and source window in pixels. Reproject station coordinates to EPSG:32644, compare against the raster transform and extract the recorded window using GDAL `-srcwin`. The window covers 2.70 × 1.64 km at 10 m per pixel. The display copy is enlarged threefold with a ring at the centre and converted to WebP. Keep the satellite label, source and modification credit, and check the crop for clouds or missing coverage when refreshing. Do not infer platform or entrance positions from the ring.

## Metro network

The catalog was reviewed on 13 December 2026 against the [CMRL timetable](https://chennaimetrorail.org/wp-content/uploads/2026/11/First-and-last-train-timings_terminal_w.e.f.-24.11.2026.pdf), [Yellow Line directory](https://chennaimetrorail.org/phase-one/yellow-line/) and [CMRL newsletter](https://chennaimetrorail.org/wp-content/uploads/2026/11/Sep-Oct-2026-Newsletter-Final.pdf). The Blue, Green and Yellow lines serve 51 unique stations in the guide. The Yellow service adds ten unique stations and shares Vadapalani with Green. The six intermediate stops recorded as unfinished at that review between Porur Junction and Vadapalani are [excluded from passenger routes](https://timesofindia.indiatimes.com/city/chennai/six-metro-stations-between-vadapalani-and-porur-may-open-only-by-mid-2027/articleshow/136036036.cms).

[CMRL’s Phase II map](https://chennaimetrorail.org/wp-content/uploads/2025/03/Phase-II-Map-Updated-Map-PHASE-2.pdf) and [project status](https://chennaimetrorail.org/project-status-2/) inform the construction guide. Planned station names can change. The [three proposed extensions](https://www.newindianexpress.com/cities/chennai/2026/Dec/10/chennai-metro-phase-iii-cost-pared-by-rs-1150-crore) reflect reporting on 10 December 2026. Use the official timetable for service hours.

Each station links to its CMRL entrance page and Wikidata item. Yellow Line pins use approximate coordinates from Wikidata and English Wikipedia station pages. Of 51 station records, 47 show the station itself. Four Yellow Line stations use [labelled Chennai Metro network photographs](IMAGERY.md#what-each-place-image-represents) under CC BY-SA 4.0 and retain their [original station diagrams](ARTWORK.md#thumbnails-diagrams-and-icons) as optional illustrations.

The station order in `data/metro.txt` supplies stable numeric keys to [line definitions](../src/catalog/lines.js). Append stations without renumbering existing entries. The operating lines share Central, Alandur and Vadapalani as interchanges. Keep [future corridors](../src/catalog/network.js) separate from passenger routes until CMRL confirms service.

## Maps, history and licenses

Preserve the notices in `public/`, the application credits and the [routing data attribution](../public/routes/README.txt). Street estimates and bus lookups use © OpenStreetMap contributors via Geofabrik under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The historical comparison retains Overture Maps, TomTom and OpenStreetMap credits. Online map attribution also covers OpenFreeMap and OpenMapTiles.

The [road graph metadata](../data/streets.json) records the [28 December 2026 Southern Zone extract](https://download.geofabrik.de/asia/india/southern-zone/southern-zone-261228.osm.pbf), SHA-256, bounding box and outputs. Reuse the exact file if retained or review a newer [Geofabrik release](https://download.geofabrik.de/asia/india/southern-zone.html) and record the change. The app links to [walking](../public/routes/walk.bin), [driving](../public/routes/drive.bin), [cycling](../public/routes/cycle.bin) and [bus](../public/routes/stops.json) databases and the [format and notices](../public/routes/README.txt). The 185 walking and driving anchors and 96 cycling anchors represent nearby road points. Nine places have neither a walking nor a driving anchor. Do not infer a navigable entrance, an accessible path or current road conditions.

The separate OpenStreetMap sample has 1,096 named stops or stations, including 151 Tamil labels. It includes 41 partial OpenStreetMap bus relations with 26 distinct references. Exact route order, boarding side, diversions and service require a check with [MTC](https://mtcbus.tn.gov.in/Home/bustimingsearch). The five new bus pins in the register are map features. The operator link is for verification and does not certify service.

The [historical alignment](../data/alignment.json) uses nine reference points. It is approximate.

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

The [additional photo register](../data/field-photos.json) identifies 69 Commons photographs by place ID, file page, rendition URL, author, license, license URL, acquisition date, dimensions and WebP checksum. Keep these separate from the older importer. Verify subject, permitted reuse, attribution, modification and share-alike requirements on each Commons file page before replacing an image. Preserve unknown capture dates as null. Inspect full and thumbnail crops and edit both language descriptions in [gallery metadata](../src/catalog/field-photos.json). Retain credits in the app and update the [asset manifest](../data/assets.json) after conversion. No Commons imagery grants permission to photograph a site today.

### Route graphs and historical layers

Use a separate work directory for staged inputs. From the project root, with Python, osmium, NumPy and SciPy installed, run the following against the reviewed regional PBF.

```sh
python3 scripts/data/local_extract.py /path/to/region.osm.pbf .cache/transport
python3 scripts/data/stops.py .cache/transport
python3 scripts/data/mobility.py .cache/transport
```

[Extraction](../scripts/data/local_extract.py) records ways, barriers and named public transport features. [Stop preparation](../scripts/data/stops.py) joins named stops with ordered route members. [Graph preparation](../scripts/data/mobility.py) selects ways by mode, excludes access restrictions and retains shortest paths between reviewed pins. Compare changes in the anchor lists, paths, stops and relations before copying the three binary files and `stops-index.json` (as `stops.json`) into `public/routes/`. Replace the networks object in `data/streets.json` from staged `graphs.json`, then update the release, input hash, extent, visible dates, notices and credits. Run `node scripts/manifest.mjs`. Review the bus labels and sample point-to-point traces against source maps. Never publish staging files.

After staging a reviewed replacement and updating the register, run the [offline comparison](../scripts/data/verify-extract.mjs) from the project root.

```sh
node scripts/data/verify-extract.mjs /path/to/region.osm.pbf .cache/transport
```

This checks the input hash, graph hashes, release date, bus index and each direct OpenStreetMap reference against the staged coordinates. Review names side by side. A one-metre tolerance detects drift between two records derived from the same source. It says nothing about survey accuracy. For example the Valasaravakkam point has a variant spelling in the extract. The [temple department](https://hrce.tn.gov.in/hrcehome/index_temple.php?tid=117) supplies the published name and an [independent location reference](https://en.wikipedia.org/wiki/Velveeswarar_Temple%2C_Valasaravakkam) identifies the same site.

- [streets.py](../scripts/data/streets.py) is the older Overture preparation tool for the historical comparison. Use [comparison metadata](../data/comparison-roads.json) and the matching `.cache/roads.parquet` with NumPy, PyArrow, SciPy and Shapely. Keep the outputs separate from the navigation data.
- [alignment.py](../scripts/data/alignment.py) checks the road input hash and historical scan record. Review the staged `madras.bin` and `alignment.json` together before replacing the copies in `public/routes/` and `data/`.
- [archive.mjs](../scripts/data/archive.mjs) and [historical-map.mjs](../scripts/data/historical-map.mjs) stage the Central Station image and the map scan. Both support `--publish-local` after review.

Run `npm run check` followed by `npm run qa` to verify connectivity, map navigation and historical overlays.

## North Chennai additions (checked 28 December 2026)

All six records have photographs. Ennore Creek remains a context pin without a street anchor. Opening hours, fees and accessibility are unverified. Tamil names and text need a native review.

| Place | Coordinates source |
| --- | --- |
| Thyagaraja Temple, Tiruvottiyur | https://en.wikipedia.org/wiki/Thiruvotriyur_Temple |
| Kalikambal Temple | https://en.wikipedia.org/wiki/Kalikambal_Temple |
| St Mary's Co-Cathedral | https://en.wikipedia.org/wiki/St_Mary%27s_Co-Cathedral |
| Kasimedu Fishing Harbour | https://stationeryprinting.tn.gov.in/gazette/2015/29-II-2.pdf |
| Ennore Creek | https://en.wikipedia.org/wiki/Ennore_Creek |
| Ennore Railway Station | https://en.wikipedia.org/wiki/Ennore_railway_station |

## Opening hours

Stored in `src/catalog/visits.js`. Government Museum, Egmore: https://govtmuseumchennai.org/ (read through search on 28 December 2026). The ticketing subdomain still lists 9:30 am to 5 pm; confirm with the museum and recheck every few months.

Checked 29 December 2026: Madras Crocodile Bank (https://madrascrocodilebank.org/visit_us) and DakshinaChitra (its visitor page, https://dakshinachitra.net/visit/).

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
| Luz Church | Mylapore | 80.2623306, 13.03818 | [Location](https://www.openstreetmap.org/way/1419893342) · [Reference](https://archdioceseofmadrasmylapore.in/parishes/?id=36) |
| Ramakrishna Math · Universal Temple | Mylapore | 80.2674575, 13.0310976 | [Location](https://www.openstreetmap.org/way/208572071) · [Reference](https://chennaimath.org/spiritual) |
| Wallajah Mosque | Triplicane | 80.2726204, 13.0636602 | [Location](https://www.openstreetmap.org/way/1080595427) · [Reference](https://www.iitk.ac.in/doms/icfmcf/assets/data/Visitors-Guide.pdf#page=8) |
| Annai Vailankanni Shrine Basilica | Besant Nagar | 80.2699823, 12.9952007 | [Location](https://www.openstreetmap.org/way/355724162) · [Reference](https://annaivailankannibasilicachennai.com/mass-timings) |
| Tiger Cave | Saluvankuppam | 80.2092788, 12.6570399 | [Location](https://www.openstreetmap.org/way/123059911) · [Reference](https://www.incredibleindia.gov.in/en/tamil-nadu/mamallapuram/tiger-cave) |
| Higginbothams Bookshop | Anna Salai | 80.2664495, 13.0652631 | [Location](https://www.openstreetmap.org/way/931353321) · [Reference](https://en.wikipedia.org/wiki/Higginbotham%27s) |
| Tamil Nadu Police Museum | Egmore | 80.2630336, 13.0739102 | [Location](https://www.openstreetmap.org/way/355095196) · [Reference](https://tnpolicemuseumchennai.com/visit-museum/) |
| Langs Garden Park | Pudupet | 80.2671426, 13.0722445 | [Location](https://www.openstreetmap.org/way/214711576) · [Reference](https://www.mypacer.com/parks/291137/langs-garden-park-chennai) |
| Ega Cinemas | Kilpauk | 80.2403937, 13.0778908 | [Location](https://www.openstreetmap.org/way/215475864) · [Reference](https://www.district.in/movies/ega-cinemas-rgb-laser-kilpauk-chennai-CD1042615) |
| Ashok Nagar Circle Library | Ashok Nagar | 80.2142, 13.03194 | [Location](https://www.openstreetmap.org/node/4317995092) · [Reference](https://www.latlong.net/poi/district-circle-library-ashok-nagar-520123) |
| Agatheeswarar and Velveeswarar Temple | Valasaravakkam | 80.1777022, 13.0413889 | [Location](https://www.openstreetmap.org/node/597593837) · [Reference](https://hrce.tn.gov.in/hrcehome/index_temple.php?tid=117) |
| Sri Sai Nagar Park | Thoraipakkam | 80.2344608, 12.9515472 | [Location](https://www.openstreetmap.org/way/468598860) · [Reference](https://www.mirrornow.in/chennai-news/greater-chennai-corporation-repairs-sri-sai-nagar-park-article-154758191) |
| Manali MTC Terminus | Manali | 80.2571585, 13.1699771 | [Location](https://www.openstreetmap.org/node/321659385) · [Reference](https://mtcbus.tn.gov.in/Home/bustimingsearch) |
| Mogappair West Bus Terminus | Mogappair | 80.1704109, 13.0822086 | [Location](https://www.openstreetmap.org/node/5230370403) · [Reference](https://mtcbus.tn.gov.in/Home/bustimingsearch) |
| Poonamallee MTC Terminus | Poonamallee | 80.0949546, 13.0511602 | [Location](https://www.openstreetmap.org/node/248454339) · [Reference](https://mtcbus.tn.gov.in/Home/bustimingsearch) |
| Kelambakkam Bus Station | Kelambakkam | 80.2219138, 12.7862772 | [Location](https://www.openstreetmap.org/way/125234704) · [Reference](https://mtcbus.tn.gov.in/Home/bustimingsearch) |
| Sholinganallur Bus Stop | Sholinganallur | 80.2275695, 12.901036 | [Location](https://www.openstreetmap.org/node/12361399925) · [Reference](https://mtcbus.tn.gov.in/Home/bustimingsearch) |

### Evidence and reuse

- Wikipedia coordinates are secondary references. Article text is subject to [Wikimedia terms](https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use) including CC BY-SA. Wikidata structured data is CC0. Mapcarta links identify OpenStreetMap features. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL. Retain this credit and consult the licence before distributing a derived database.
- District cinema and dining listings, OpenCorpData and Jain Stavan are secondary sources. Recheck the exact branch, spelling, address and pin. No menus, reviews, ratings, directory photos or screenshots are republished. Official sites, news articles and directories retain their rights. Use factual references and original bilingual writing. Gallery images and collection covers have their own credits and reuse terms.
- See [Southern Railway](https://sr.indianrailways.gov.in/offerings/schemes-and-services/preview/757) for rail schedules and [MTC](https://mtcbus.tn.gov.in/Home/bustimingsearch) for buses. The station layer covers a selection of rail points. Services and interchanges need operator confirmation.
- Historical context uses [the railway opening record](https://swr.indianrailways.gov.in/uploads/files/1600160163987-Formal%20opening%20of%20Madras%20Railway.pdf), [Integral Coach Factory](https://icf.indianrailways.gov.in/ministry/about-us), [AVM](https://www.avm.in/avm-heritage-museum), [Anna Centenary Library](https://www.annacentenarylibrary.org/) and [reporting on Victoria Public Hall](https://www.newindianexpress.com/cities/chennai/2025/Dec/24/victoria-hall-gets-back-its-lost-glory-opened-to-public-in-chennai). The old municipal news PDF returned 404. Area and cinema readings include [Kodambakkam](https://www.sahapedia.org/conversation-prof-venkatesh-chakravarthy-film-studios-chennai-history-and-challenges), [Washermanpet](https://www.dtnext.in/news/chennai/washermanpet-chennais-lanes-of-labour-and-legacy-844406), [On screen in Chennai](https://www.deccanchronicle.com/lifestyle/viral-and-trending/270816/madras-day-madras-through-films.html). Historical film references do not establish rights to visit or shoot there.
- See [district emergency contacts](https://chennai.nic.in/helpline/), [IMD Chennai](https://mausam.imd.gov.in/chennai/), [INCOIS wave alerts](https://incois.gov.in/site/services/hwa.jsp) and [Tamil Nadu](https://www.tn.gov.in/about_tn.php) for local information. [BAPASI](https://www.bapasi.com/) and the [fair programme](https://www.chennaibookfair.com/events) support an editorial calendar item. See [editorial maintenance](CITY_UPDATES.md#editorial-calendar).

### Hours, admission and facilities

Use [visitor data](../src/catalog/visits.js) for the published schedule text, recurring IST intervals, dated facilities and admission amounts. Preserve conflicting evidence as a confirmation warning. A stated ramp, wheelchair or dedicated toilet does not verify a continuous step-free route or room dimensions. Free admission requires explicit evidence. Family, photography, indoor and seasonal picks reflect editorial judgment.

- [Madras Crocodile Bank](https://madrascrocodilebank.org/visit_us)
- [DakshinaChitra](https://dakshinachitra.net/visit/)
- [Government Museum](https://govtmuseumchennai.org/)
- [Victoria Public Hall](https://gccservices.in/victoriapublichall/visit)
- [Anna Centenary Library](https://www.annacentenarylibrary.org/) · [Anna Centenary Library · facilities 1](https://www.annacentenarylibrary.org/pages/view/for-differently-abled-persons) · [Anna Centenary Library · facilities 2](https://www.annacentenarylibrary.org/pages/view/facilities)
- [AVM Heritage Museum](https://www.avm.in/avm-heritage-museum)
- [Gangadeeswarar Temple](https://hrce.tn.gov.in/hrcehome/index_temple.php?action=pooja_info&tid=232)
- [Madras War Cemetery](https://www.incredibleindia.gov.in/en/tamil-nadu/chennai/madras-war-cemetery)
- [Roja Muthiah Research Library](https://rmrl.in/en/visit)
- [VGP Marine Kingdom](https://vgpmarinekingdom.in/)
- [Little Mount · St Thomas Cave](https://www.newindianexpress.com/amp/story/cities/chennai/2026/Jun/02/slices-of-nature-in-chennai)

- [Vandalur Zoo timings and entry rules](https://aazp.in/zoo-timings/), [tariff](https://aazp.in/tariff-of-zoo/) and [amenities](https://aazp.in/visitor-amenities/). Keep the last ticket cutoff and powered wheelchair restriction separate from closing time.
- [Chennai Snake Park](https://chennaisnakepark.in/) and [Ramakrishna Math](https://chennaimath.org/spiritual) for visitor hours, camera charges where listed and the shrine’s midday break.
- [Children’s Museum](https://govtmuseumchennai.org/museum-section/childrens-museum) for building-specific ramp and lift information.
- See the [station lift and parking review](IMAGERY.md#physical-access) for station-specific sources, the staging command, beach access cautions and wheelchair services.
- [CMRL network facilities](https://chennaimetrorail.org/facilities-for-differently-abled-people/) and [Central and Meenambakkam facilities](https://chennaimetrorail.org/wp-content/uploads/2026/09/Press-Release-04.07.2026-English.pdf#page=1). Preserve the distinction between network design, a specific station and the paid area.

### Maintenance intervals

Check urgent notices and imminent programmes daily. Recheck food branches monthly, venue charges, hours and facilities quarterly, and pins, aliases, transport references and historical links every six months or after a reported change. These are editorial targets. Only calendar items and live snapshots expire automatically. Preserve uncertainty until the relevant operator confirms a change. Seek Tamil editorial review and first-hand access checks before strengthening a claim.

Run `node scripts/check-links.mjs` when online for an optional HEAD pass on the checked-in catalog, venue and event references. Respect publisher restrictions. A failed robots check, timeout, HTTP refusal or deferred origin needs human review. A 200 response alone cannot verify content. Never point this checker at submissions. Run `npm run check` and `npm run qa` after editing.
