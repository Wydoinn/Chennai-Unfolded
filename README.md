# Chennai Unfolded · விரியும் சென்னை

Explore Chennai in English and Tamil. Browse landmarks, follow neighbourhood walks, compare old and modern maps, build a trip and find events with links to their publishers.

![Illustrated fishing boat and Chennai waterfront](public/images/art/marina-small.webp)

The guide includes a local place catalog, photographs, maps, route graphs and video fallbacks. A Node.js server refreshes programmes, civic notices and visitor information. No database, API key or scheduled rebuild is required.

## Deploy on Vercel

Push the complete project to GitHub, then [import the repository](https://vercel.com/new) with Vite and the default project root. [vercel.json](vercel.json) runs the release checks, serves `dist/` and maps the health probe. Live refreshes on demand using Vercel Functions and Runtime Cache. No manual environment settings are required. Follow the [Vercel guide](docs/PRODUCTION.md#deploy-on-vercel) for verification, custom domains and rollback.

## Run locally

Use Node.js 26 and npm. The [version file](.nvmrc) selects the tested Node major for compatible version managers. From the project directory, run

```sh
npm ci
npm run dev
```

Open the address printed by Vite, usually [localhost on port 5173](http://127.0.0.1:5173/). No environment file is required. Dev mode loads the city feeds on demand.

## Build and serve

```sh
npm ci --include=dev
npm run check
npm start
```

Open the [home page](http://127.0.0.1:4173/) or [Live](http://127.0.0.1:4173/?view=live). The production server listens on port 4173 on all interfaces by default. Set `HOST=127.0.0.1` for local-only access.

**For a public deployment**, follow the [production guide](docs/PRODUCTION.md). It covers the release files, public URL, persistent cache, provider settings, health checks and rollback. A static copy of `dist/` alone cannot run the publisher scheduler.

## Using the guide

Scroll from Marina through the neighbourhood postcards and the 1914 street map to the four lighthouses and Park Town at night. The light controls jump to the shore, sunset and night chapters. Open Menu for all views and the transport directories. The wordmark returns to Home.

Read the [design decisions and verification report](docs/DESIGN_DECISIONS.md) for the day’s sequence, design system, motion fallbacks and measurements.

| View | Features |
| --- | --- |
| Home | Animated waterfront, landmark film, neighbourhood postcards and guided flyovers |
| Discover and map | Bilingual search, landmark stories, station information and a low-power local map |
| Time Travel | Draggable years, archival photographs and the 1914 street comparison |
| Plan | Seven days of five stops each, walking, cycling and driving estimates, Metro connections and shareable previews |
| Saved | A postcard collection of saved, visited and recent places, personal lists and offline tools |
| Live | Chennai time, weather, air quality, transport news, access notices and events filtered by date, type or venue |

The [city update service](docs/CITY_UPDATES.md) uses Asia/Kolkata dates, displays source links and marks older information during outages. Event titles retain their original language when a translation is unavailable. Check with the organizer before travelling.

Plans, language, bookmarks and viewing preferences stay in browser storage. Shared links can include selected places and itinerary stops. Map tiles and environmental estimates use external services. See [data sources](docs/DATA_SOURCES.md) for details.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Build the site in `dist/` |
| `npm start` | Serve the build and run scheduled publisher checks |
| `npm run lint` | Check JavaScript with ESLint |
| `npm run format` | Format application, API, script and test code in place |
| `npm test` | Run deterministic unit and repository checks |
| `npm run check` | Run lint, tests, asset verification, build and a production HTTP smoke test |
| `npm run qa` | Run the browser suites against the existing default build, starting a temporary local server |
| `npm run clean` | Remove build output, local caches, reports and temporary metadata |

For a source-only directory, stop local servers, save any reports or staged imports you need and run `npm run clean -- --fresh`. This also removes `node_modules/`. Restore dependencies with `npm ci`. Keep a production cache outside the checkout.

## Verify in browsers

After `npm run check`, install the browser engines and run the full suite.

```sh
npx playwright install chromium firefox webkit
npm run qa
```

See the [release checklist](docs/REVIEW.md) for browser coverage, individual checks and optional profiling.

## Project guide

- [Architecture](docs/ARCHITECTURE.md) describes the browser views, API, caching and offline support.
- [Publisher inventory](docs/CITY_UPDATES.md) lists sources, refresh intervals, expiry rules and coverage limits.
- [Data and attribution](docs/DATA_SOURCES.md) records catalog inputs, map data and maintenance procedures.
- [Artwork and media](docs/ARTWORK.md) explains how to regenerate the optional visual assets.

## Distribution

See the [MIT license](LICENSE) for the application code. The package is marked private to prevent accidental npm publication. Review the separate [third-party notices and credits](docs/DATA_SOURCES.md#distribution-notices) before redistribution. Preserve the attribution files and in-app credits.

## Support the Project

If you enjoy this project, consider supporting its continued development.

[![GitHub Sponsors](https://img.shields.io/badge/GitHub%20Sponsors-EA4AAA?style=for-the-badge&logo=githubsponsors&logoColor=white)](https://github.com/sponsors/Wydoinn)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black)](https://www.buymeacoffee.com/wydoinn)

## Discover and plan

All 194 places include local images with English and Tamil descriptions. Labels identify related subjects, station diagrams and illustrations. See the [image and access register](docs/IMAGERY.md) for sources and the remaining photo gaps.

Discover → **Rail** covers 105 suburban and MRTS stations. **Bus** lists 696 route numbers matched to MTC’s public directory and groups 5,438 boarding codes under 3,146 stop names. Choose **Include extra timetable codes** to browse all 1,117 numbers in the local timetable. Search for a station code, a train number or a route such as `21G`, then open **Find a connection**, a departure list or a route map. Each rail station and corridor has a distinct image. [Photo labels](docs/IMAGERY.md) separate station photographs, construction and satellite views. The bus directory groups directions by route number and uses text-only listings. These are dated schedules. See [transit coverage, sources and limitations](docs/TRANSIT.md).

In **City map**, switch between Places, Metro, Rail and Bus. Select a Metro line, search for a rail corridor or enter a bus route number and choose a direction. You can also look up a stop by name or code without choosing a route.

In Discover, open Metro to browse the station gallery or filter stations by published lift or parking entrances and documented restrooms. All 51 records show a photograph. Four labelled network views remain on the list for station-specific photography. Open visitor details for the entrance codes and operator link. Check lift availability with the station before travel.

Open Discover → Neighbourhoods & collections or start at `?view=atlas&district=mylapore` and `?view=atlas&collection=cinema`. Search in either language. Try `breakfast spots in Mylapore`, `places near Chennai Central` or `மழை`. Filter by proximity, zone, transport, hours and reported facilities, then open Map results. Distances to nearby pins are straight lines. Unknown amenities do not qualify for positive filters.

Choose **Photo spots** in Discover to explore six linked photography trails. Look up a bus stop by name or route number in **Find a bus stop**, or open a place’s visitor details for nearby stops. Plan compares walking, driving and cycling estimates and shows possible bus connections. Check actual service and boarding points with the operator. Cycling estimates may follow streets with mixed traffic.

Open a place to see its sources, add it to a named list or prepare a correction. Saved places includes list sharing, visited area counts, JSON backups, update checks and large-photo removal. In Plan, check a day or suggest stops, review transfer allowances and export tentative calendar entries. Shared plans carry stop IDs only. [Community review](docs/CITY_UPDATES.md#community-review) uses a downloaded file or an optional standalone inbox. No submission is automatically published.

The production build writes bilingual `place/`, `area/` and `collection/` pages. Set `SITE_URL` to the public origin at build time for absolute canonical URLs and a sitemap, or use the production Vercel URL. See the [expansion report](docs/EXPANSION.md), [source register](docs/DATA_SOURCES.md#expansion-sources-and-review-register) and [moderation instructions](docs/CITY_UPDATES.md#community-review). Online link checking is optional with `node scripts/check-links.mjs`.
