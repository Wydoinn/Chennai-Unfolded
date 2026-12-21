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

The catalog contains 78 destinations and 51 Metro stations. Its 129 gallery entries include 124 photographs, four bilingual station diagrams and one labeled illustration. The archive photographs and city film have separate credits.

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

Keep the source links, attribution text and license files with the material they describe. The original application code has no project-wide license declaration. Bundled materials have their own notices.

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
