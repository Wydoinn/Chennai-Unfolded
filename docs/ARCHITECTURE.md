# Application architecture

[Chennai Unfolded](../README.md) is a bilingual Vite application. The browser renders the views and stores personal plans. The production Node server serves the built files, same-origin city feeds and a lightweight health check.

## Code layout

| Area | Responsibility |
| --- | --- |
| [src/main.js](../src/main.js) | Read the URL, mount the current view, handle navigation and dialogs, and release the previous view’s resources |
| [src/shared](../src/shared/) and [src/styles](../src/styles/) | English and Tamil UI, search, link parsing, browser storage, audio and shared styles |
| [src/home](../src/home/) and [src/cinema](../src/cinema/) | Waterfront, maritime history, postcards and interactive landmark film |
| [src/catalog](../src/catalog/) | Place records, photographs, station data, Discover, saved places and credits |
| [src/map](../src/map/) | MapLibre rendering, local map, flyovers, search and selection |
| [src/transit](../src/transit/) | On-demand rail and MTC data, station pages, dated schedules, connection search and map scopes |
| [src/planner](../src/planner/) | Shared and personal itineraries, Metro connections and street estimates |
| [src/history](../src/history/) | Historical chapters, station photographs and map comparison |
| [src/live](../src/live/) and [server/calendar.js](../server/calendar.js) | Weather, air quality, calendar, reports, transport and expiring notices |
| [media](../media/) | Source illustrations, variable fonts and depth inputs for offline preparation |
| [public](../public/) | Files copied to the deployment, including compressed illustrations, scene data, route graphs and license files |
| [scripts](../scripts/) and [tests](../tests/) | Production server, data and media tools, build checks and browser tests |

## Navigation and state

The app uses query parameters so a visitor can share a specific view. Append the examples below to the site root.

| Example | Opens |
| --- | --- |
| `?view=home&lighthouse=1844` | The freestanding stone tower story |
| `?view=home&lighthouse=1894` | The High Court dome story |
| `?view=atlas&story=marina` | Marina Beach details |
| `?view=atlas&district=royapuram` | Neighbourhood with nearby transport |
| `?view=atlas&collection=cinema` | Curated cinema trail |
| `?view=map&overview=1&pins=avm,napier` | Selected pins without an implied route |
| `?view=atlas&section=guides` | Neighbourhood guides |
| `?view=atlas&section=rail&stop=MAS` | Chennai Central station board, entrances and nearby transport |
| `?view=atlas&section=bus&q=21G` | MTC directions and variants |
| `?view=map&layer=rail` | Suburban and MRTS overview |
| `?view=atlas&section=metro` | Stations, mapped lines and planned extensions |
| `?view=map&layer=metro&place=metro-vadapalani` | The Green and Yellow interchange |
| `?view=tour&place=fort` | A citywide flyover starting at Fort St. George |
| `?view=plan&days=fort,central~marina,light` | A two-day itinerary preview |
| `?view=history` | The historical timeline and street comparison |
| `?view=live` | Current conditions, events and transport |

[Catalog assembly](../src/catalog/content.js) joins records by stable place ID. The two High Court lights share one map pin and bookmark. Their timelines, detail views and galleries use the selected year to distinguish the structures.

[Map scope](../src/map/map-scope.js) determines which pins and stops belong to a view. A curated trip uses its own stop list. The citywide flyover visits each eligible place once. **All places** clears the restricted view. The local renderer uses the same catalog and selection rules as the interactive map.

Plans store up to seven days with five stops per day. A shared URL opens a preview. Copying a day adds it to the personal plan. The browser also stores language, bookmarks, recent places, visit history, low-power mode and explicit sound preferences. Cleaning the checkout leaves this browser data intact.

## Media and accessibility

[The day controller](../src/home/day.js) reads native scroll geometry in the [shared animation queue](../src/shared/frames.js). Each callback requests another frame only while it has work to do. The queue sleeps in a hidden tab. The view abort signal disconnects the observers and releases scene resources. Page restoration and changes to the size of the guide also request a frame.

The painted skyline, shade and landmark targets move together. The tide shader positions the nearer boat separately. A fallback video waiting for playback leaves the scroll effects active. Saving a pause, choosing low power or requesting reduced motion stops them. The morning rail keeps its native horizontal scrolling. The lighthouse uses the actual distance travelled by its sticky panel. The four readings share a grid cell on desktop so changing years cannot change that distance. Phones keep the year buttons and animate the shore as it enters the viewport.

The 1914 comparison reserves space on Home and requests the two layers as it approaches the viewport. The Home margin reuses the decoded historical sheet. Scrolling adjusts the divider until the reader uses or focuses a comparison control. A swipe starting on the caption leaves the divider automatic. Time Travel keeps manual control of that comparison and replaces only its article when the visitor scrubs the timeline.

An observer with a 520px margin starts the street, lighthouse and Park Town prints ahead of the viewport. The night renderer has a transparent drawing buffer with a full-size decoded print underneath it. WebGL context loss removes the canvas. A separate gradient spans the join even while the image is loading. The postcard rail still defers offscreen prints.

The planner draws its straight segments from the ordered catalogue coordinates using a local equirectangular projection. This drawing requires no map bundle or requests. Routing, travel estimates and printing keep their original inputs.

The directory shares the selected plate with the story through a View Transition when supported. Direct links and reduced motion open the same native dialog immediately. Stop reordering measures each place before and after the change and animates the difference for 230 ms. Read [the design log](DESIGN_DECISIONS.md) for the rationale and lab results.

Home checks its saved sound preference and schedules the synthesized surf after starting the cover. A 55 ms volume ramp softens the onset. If the browser blocks autoplay, the control shows **Play sound** until playback starts on an eligible interaction. Leaving Home or hiding the tab suspends audio.

The illustrated cover has a static poster, a real-time scene and a video fallback. The city film can show photographs when 3D rendering is unavailable. Test the low-power and reduced-motion paths after changing visuals. See the [media workflow](ARTWORK.md).

After the poster paints, [the tide renderer](../src/home/tide.js) decodes four local textures. Compact displays with OffscreenCanvas can compile the shader and upload textures in a worker. The same page clock sends each frame and coalesces changes while a frame is in flight. If the worker is unsupported or fails to start, the ordinary canvas renderer takes over. The waterfront shader targets 30 draws per second at rest and up to 60 during scrolling, pointer or light changes. It stops drawing when hidden or covered by a dialog. Keyboard focus starts loading a postcard even when an intersection observer has yet to see it. Park Town loads its depth renderer near the viewport and redraws as the camera settles.

The film loads its Three.js scene on demand. [Caption and fade timing](../src/cinema/titles.js) is derived directly from the scrubber position. Pausing or enabling reduced motion leaves the caption visible. Standard screens use resized local photographs and matching masks. The original plates remain available for higher resolution.

## Live data

The Live illustration uses only the validated forecast model and its timestamp. Disabled, missing and stale models do not draw a sky. Failed requests keep the retry controls. Air quality and the events feed are independent.

The [city information system](CITY_UPDATES.md) supplies the Live calendar, visitor notes, seasonal guides, neighbourhood walks, landmark stories, Metro releases and planner. The Node server checks the fixed publisher registry in the background. It keeps a separate last-good snapshot and retry deadline for each resource. Clients independently enforce Chennai deadlines even while disconnected.

Weather and air quality remain independent browser requests with a fixed Chennai coordinate. A failed refresh marks recent observations stale. The guide omits readings over two hours old and hides past forecast days.

## Hosting

Follow the [production guide](PRODUCTION.md) for environment variables, deployment files, health probes and rollback. Vite mounts both API handlers under the configured base path during development. These handlers refresh on demand. The standalone Node server serves the site from the domain root. On [Vercel](PRODUCTION.md#deploy-on-vercel), the [functions](../api/) handle health and feeds while the CDN serves the built site.

The client libraries are compiled into the browser bundles during the build. The deployed Node process uses `sirv`, `jsdom`, `robots-parser`, the local API modules and the shared response headers. Build with development dependencies installed. The separate runtime can install only production dependencies.

| Path | Handler |
| --- | --- |
| `/healthz` | Node liveness probe. No network or publisher calls. |
| `/api/updates` | Shared versioned snapshot with publisher health, checked times and expiry limits. |
| `/api/suggestions` | Optional POST-only standalone review queue. No public list or automatic publication. |
| `/api/calendar` | Compatibility array of dated city listings from the same cache. |
| Other paths | Static build files. Unknown paths return HTTP 404. The query string controls the active application view. |

### Offline behavior

[Vite’s build plugin](../vite.config.js) hashes the offline file list into the [service worker](../src/sw.js). The first successful installation caches the app shell, thumbnails, fonts, artwork and routing data. A full-size photograph can fall back to its thumbnail. Videos, large 3D assets and live feeds require separate requests.

The worker registers after page load and requests its installation files at low priority. Offline maps use the local renderer. Installation also retains MapLibre and its worker for the first map visit in an open tab after an upgrade removes the previous hashed scripts. The foreground page loads them only on map entry. The film scene and rooftop renderer stay outside this cache. The Node server negotiates Brotli and gzip variants generated after hashing. A different host needs equivalent compression to reproduce the transfer measurements. Leave the route binaries unchanged.

Revalidate the HTML and service worker. Use immutable caching only for hashed assets. Preserve the [response headers](../scripts/headers.mjs), MIME types and byte-range support for video. Serve `routes/*.bin` with their embedded gzip bytes intact. After changing paths or caching, run `npm run check` and `npm run qa` to exercise subdirectory hosting and worker replacement.

## Expansion data contracts

- [Field records](../src/catalog/fieldwork.js) add a bilingual note pair, ID, category, neighbourhood, names, aliases, longitude and latitude, scope, checked date and optional reference, pin URL, corridor and address. The [catalog join](../src/catalog/content.js) normalizes these into the existing `en` and `ta` story shape. A gallery asset is optional.
- [Visitor data](../src/catalog/visits.js) keys practical facts, evidence URLs and dates by ID. Absent properties mean unknown. Regular schedule slots use minutes after midnight in Chennai, end exclusive, with Sunday indexed zero. A visit can finish exactly at closing. Disputes require confirmation. [Planner logic](../src/planner/schedule.js) ranks by proximity and checks each candidate against constraints. Unmapped transfers retain an explicit allowance. Saved days remain arrays of IDs. Day form preferences stay local. Calendar files convert IST wall time to UTC.
- [Collections](../src/catalog/guides.js) use ordered IDs and paired titles and introductions. [Areas](../src/catalog/neighbourhoods.js) group non-Metro pins, derive slugs and join stop orders and related records. Their first point anchors nearby results. [Static rendering](../scripts/metadata.mjs) uses the same records as Discover. Saved, visited and custom lists use stable IDs. A backup may include `lists: [{title, ids}]`. Imports merge matching names, validate IDs and cap lists at 20, titles at 48 characters and files at 500 KB. Shared list links omit the title.
- The [service worker](../src/sw.js) also caches successful same-origin static guide visits and full place images on demand. Installation includes the planner helper. The [storage controls](../src/shared/offline.js) inspect this scope, request an update or remove large place images while retaining thumbnails and personal data. Cached guide pages can be evicted by the browser or replaced on a worker update. The worker does not archive provider tiles.
- [Update snapshots](../server/refresh.js) include an additive `changes` array for current cancellation and postponement records. Older responses default to an empty array. [Contributions](../src/shared/submission.js) are portable files with `topic`, `place`, `detail` and `evidence`. A configured [Node inbox](PRODUCTION.md#optional-private-review-inbox) may receive the same fields only after explicit action. Both file and server paths share normalization. The append-only journal stores reception and decision timestamps, IDs and actions. Review URLs are never fetched by the handler.
- [Street data](../data/streets.json) now separates the three routing networks from [historical alignment inputs](../data/comparison-roads.json). A graph holds directed edges with durations and metres, compact geometry and per-place anchor offsets. Walking and driving accept at most 450 m to a road point. Cycling accepts 225 m and drops long or circuitous legs and days above 20 km. Static speeds omit traffic, turn restrictions and last-metre access. [Transport downloads](../public/routes/README.txt) describe the format and licences.
- [Bus lookups](../src/planner/buses.js) index stop IDs, names, optional Tamil names, coordinates and partial ordered relation members on demand. Nearby stops use a 1 km straight-line radius. A suggested reference requires ordered distinct members within 750 m of the respective ends and a combined approach shorter than the gap between destinations. The service worker retains the stop index. Mapped route references never set itinerary times.
- [Route loading](../src/main.js) defers Discover and Saved, history, Live and the city film. The view session prevents late loads from replacing the current view. The [walks](../src/catalog/walks.js) used by Home and Plan stay separate from the neighbourhood directory. The worker caches these guide modules on installation.
- [Station facilities](../src/catalog/station-access.json) store separately reviewed street lift and parking entrance arrays keyed by station ID. Empty arrays represent missing entrance codes. See [access review and update instructions](IMAGERY.md#physical-access).
- [Image descriptions](../src/catalog/image-details.json) supplement existing captions. An optional [context label](../src/catalog/image-labels.js) explains when a photograph shows a related subject. Full-size images load on demand. A failed rendition gets one retry with the other local size.
- [Gallery additions](../src/catalog/field-photos.json) attach credited images and paired descriptions to stable place IDs. The full [source register](../data/field-photos.json) retains acquisition and rendition fields outside the client bundle. The calendar emits Event microdata only for fresh displayed automatic events with a venue. Dates stay date-only unless a local time is known. The static directory outputs Place, CollectionPage, ItemList and BreadcrumbList data with optional published contact information.
- [Weather](../src/live/services.js) accepts optional daily maximum precipitation probability in the range 0–100. Missing or invalid values stay unknown. The planner links to rainy-day options on a positive forecast and preserves the visitor’s choices.
