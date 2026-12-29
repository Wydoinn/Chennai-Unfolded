# Keeping Chennai Unfolded current

The production Node process reads public programmes and notices in the background. Open **Live → What’s on** to search by title, venue or neighbourhood, choose a type, or select a Chennai date. Use **Sources and refresh status** to check individual publishers. Each item links to the publication used. An additional official programme link appears when an approved directory supplies one.

## Coverage by view

| Area | Treatment |
| --- | --- |
| Live calendar | Dated schedules come from current publisher indexes and feeds. Annual celebrations require explicit dates for each edition. A season may have no verified listings. |
| Guindy and Vandalur alerts | Dated venue reports appear only while recent. The guide never infers that a site has reopened from the expiry of an alert. |
| Museum, zoo, Crocodile Bank, DakshinaChitra and Guindy | Venue links remain available even if an update fails. Scheduled hours, holiday information and admission are extracted where allowed. The museum's undated renovation notice is identified as undated and lists the affected galleries only. |
| Landmark and Metro station stories | A stable place ID connects programmes, regular visitor information and access notices. Station stories also show the mapped network date and operator releases. |
| Discover, postcards and planner | A neighbourhood uses the stops and publisher location text. Seasonal picks, shared previews, personal plans and station connections use the same filtered snapshot. The itinerary stores venue IDs only. Its day numbers have no implied calendar dates. |
| Local and transport news | The server requests civic and transport releases. Every headline shows its publication date. A dated headline alone cannot create an event or prove live service status. |
| Forecast, sunrise and air quality | The browser requests these separately from Open-Meteo unless disabled at build time. Ten-minute caching, stale fallback up to two hours, date validation, removal of past forecast days and reconnect retry apply. See [terms and attribution](DATA_SOURCES.md#live-publishers). |
| Route topology and Metro proposals | The station sequence, line colours, interchange graph, entrances and proposal documents describe the dated catalog. The guide displays CMRL releases and links to the journey planner. Opening a new station still requires validated coordinates, interchange topology and routing tests. |
| Historic layers, photos, street graphs and stories | The 1905 and 2006 photographs, 1914 map, dated historical chapters, photo credits, historic openings and editorial context keep their source dates. The comparison year comes from the aligned road release. The catalog review date is independent of refresh time. |
| Offline shell and metadata | The service worker caches the built guide. API responses are outside its manifest. Offline stories and plans retain their source links. The build includes a separately dated editorial calendar. Automatic events stay out of the sitemap and saved trips. |

## Publisher coverage

The [registry](../server/publishers.js) defines 19 resources. Intervals and maximum ages below are measured from the last successful verification. An earlier event or report deadline always wins. Coverage depends on what publishers announce in an extractable format.

| Publication | Data used | Interval / maximum age |
| --- | --- | --- |
| [Kalakshetra Foundation](https://kalakshetra.in/others/programs-events/) | Programme title, explicit date span, optional start time | 3 h / 36 h |
| [Bharatiya Vidya Bhavan Chennai](https://www.bhavanschennai.org/events_news.php) | Schedule captions and same-site PDF link, joining contiguous pages of the same programme | 4 h / 36 h |
| [Krishna Gana Sabha](https://krishnaganasabha.com/home) | Public event banners with dated text and title or alt text | 3 h / 36 h |
| [Madras Day RSS](https://themadrasday.in/feed/) | Festival events including walks, performances and exhibitions when a full date, venue and time are present | 2 h / 24 h |
| [Government Museum](https://govtmuseumchennai.org/), [events](https://govtmuseumchennai.org/events), [booking](https://govtmuseumchennai.org/online-booking) | Gallery notice, selected public programmes, Chennai admission and holiday rows | 1 h / 6 h, 4 h / 36 h, 12 h / 48 h respectively |
| [Chennai Wildlife Division](https://www.wlwchennai.tn.gov.in/guindy_children_park.html), [Crocodile Bank](https://madrascrocodilebank.org/visit_us), [Vandalur Zoo](https://aazp.in/zoo-timings/) | Regular visitor schedules and available adult tariff. The zoo must return all seven rows. | 12 h / 48 h |
| [Chennai Metro Rail](https://chennaimetrorail.org/press-release/) | Passenger-related WordPress release table, dated links to original releases | 30 min / 6 h |
| [Greater Chennai Corporation](https://chennaicorporation.gov.in/gcc/), [Chennai District](https://chennai.nic.in/category/press-release/) | Tamil corporation bulletin titles with dated release filenames, district headlines with explicit publication dates | 1 h / 6 h |
| [Mylapore Times](https://www.mylaporetimes.com/category/civic/) | WordPress civic news | 1 h / 12 h |
| [Indian Heritage](https://www.indian-heritage.org/musicseason/sch.html) | Dated music and dance listings, including links to new Academy programmes and Chennai sabhas | 4 h / 36 h |
| [Chennai December Season](https://www.chennaidecemberseason.com/) | Posts with a date range and a named Chennai venue | 3 h / 24 h |
| [Chennai local events](https://mychennaicity.in/chennai-local-events), [RSS](https://mychennaicity.in/chennai-local-events/feed.xml) and [news sitemap](https://mychennaicity.in/news-sitemap.xml) | JSON-LD Event objects, additional dated RSS starts outside the index horizon, and access-related XML news titles. See [publisher terms](https://mychennaicity.in/terms). | 1 h / 12 h, 90 min / 12 h, 1 h / 6 h respectively |

### Where the guide links out

- The [Music Academy](https://musicacademymadras.in/conference-concerts/) has a stable overview but [restricts reuse](https://musicacademymadras.in/terms-conditions/). The backend discovers official programme links through Indian Heritage and uses independently published dates. It never fetches or mirrors the Academy schedules.
- [DakshinaChitra](https://dakshinachitra.net/events/) prohibits scraping in its [terms](https://dakshinachitra.net/terms-conditions/). The visitor page and calendar are linked directly. Independently listed events can still match the landmark.
- [Tamil Nadu Tourism](https://www.tamilnadutourism.tn.gov.in/events) includes recurring festival descriptions and has [reuse conditions](https://www.tamilnadutourism.tn.gov.in/terms-of-use). The [state temple calendar](https://hrce.tn.gov.in/hrcehome/hrce-festival-calendar.php) spans many districts and has a [permission policy](https://hrce.tn.gov.in/hrcehome/hrce_portalpolicy.php?searchcase=termsofuse). These are discovery links. Neither a customary festival month nor a temple name alone establishes a Chennai date.
- [Karnatik Buzz](https://karnatikbuzz.com/) describes aggregated AI-assisted listings. [Madras Inherited](https://www.madrasinherited.in/heritage-walks) describes walking routes. Discovery links let readers check these directly. Private groups, client-only pages, unreliable redirects and inaccessible sites are excluded from ingestion.
- Text schedules, explicit poster captions and links to official PDFs are usable. Image-only posters, multi-column PDF tables, ticket portals and browser-rendered widgets can lose the relation between a date and an individual performance. The service skips ambiguous rows. It uses no OCR, browser farm, paid API, AI model, login, proxy or anti-bot workaround. Playwright exercises the application itself.

## Refresh and failure behaviour

1. [The production server](../scripts/serve.mjs) starts a 30-second timer that checks which sources are due even without visitors. Development, preview and [Vercel](PRODUCTION.md#live-on-vercel) refresh on demand. A request shares pending work with other requests. Cold reads wait up to 2.6 seconds and may return partial results while slower publishers finish.
2. [The HTTP client](../server/http.js) uses fixed HTTPS endpoints, checks robots.txt before requesting content and rechecks after 12 hours. It fails closed on unreadable policy responses, respects disallows and crawl delays, spaces requests per host by at least 1.2 seconds, rejects redirects, limits requests to 10 seconds (18 for the full city events index) and caps decoded responses at 3 MB. It sends ETag and Last-Modified validators when available. A 304 revalidates the stored normalized rows.
3. [Programme](../server/programmes.js) and [civic](../server/civic.js) adapters extract plain facts. [Normalization](../server/records.js) checks dates, source origins and required fields. Names and Tamil text are retained, and the renderer escapes all publisher text. An unknown venue stays unlinked. Missing ticket or organizer fields remain empty.
4. [The refresh service](../server/refresh.js) atomically replaces each valid source snapshot, retaining withdrawn occurrences privately until expiry. Cancellation, postponement and previous start dates suppress matching stale copies. Registry order gives official listings precedence. A timed cancellation leaves other timed sessions on the same day intact. Date-only cancellations cover the entire day. If the local JSON-LD index ages out, the RSS fallback can add new links for later days while suppressing known cancellations. Matching uses venue, normalized title, date and time. Variants with unrelated spelling or missing cancellation identifiers can still require manual verification at the source.
5. Explicit timed ends are exclusive. Date-only ends include the full Chennai day. A listing with just a start has no inferred duration and leaves the guide at the local day boundary. News is limited to seven days and Metro releases to fourteen. Access headlines leave sooner if a shorter dated restriction ends, or after three days without an explicit end. Headlines with relative dates such as “today” disappear at the end of their publication day. A definite reopening report can supersede an older closure headline for the same venue from that publisher. The service never infers a recurring future date or a real-time open or closed state.
6. Failures trigger exponential retry from one minute up to the normal interval, respecting longer publisher cooldowns. Failed sources keep their original verification timestamps. Last-good items carry a stale label during a failure and disappear at the earlier of the record deadline and source age limit. A successful empty snapshot removes previous listings. Malformed responses do not overwrite the last valid snapshot.
7. The browser checks the same-origin snapshot every five minutes on relevant screens, sooner during warmup or after failure, and on reconnect. A visible tab checks local deadlines every 15 seconds and sets a timer for the next expiry. Active views also recheck local deadlines without fetching. The current tab can reuse its last response offline until expiry. The server cache survives process restarts in a writable directory. A read-only installation falls back to process memory.

## Verification and maintenance

Use [the production steps](PRODUCTION.md) for the one-time release. The JSON response from `GET /api/updates` has `version`, `at`, `publishers`, `changes` and `items`. Times `checked`, `expires`, `refreshAt` and `validUntil` use epoch milliseconds. Event days and optional clocks use Chennai local time. The optional `published` field is an ISO instant. A publisher may report `ok` with zero current events.

Use `npm run check` for deterministic adapter, transport, cache and production checks. Run `npm run qa` against that build for [browser coverage](REVIEW.md#automated-checks). The runner manages its own server. The controlled-clock tests cover unattended server refresh, publishing, updates, cancellations, outages, reconnection and expiry in other browser timezones.

Ordinary refreshes require no release. If a site permanently changes its format or permission policy, inspect its public page and robots rules before changing [the registry](../server/publishers.js). Keep selectors local to an adapter and add a small synthetic fixture to [the tests](../tests/updates.test.mjs). Never use a visitor URL as a fetch target or ship raw publisher pages.

## Editorial calendar

Automatic discovery continues through the 19 publisher resources above. Check `/api/updates` for publisher health, successful refresh dates, `items` and unexpired `changes`. The Live view distinguishes explicit cancellations and postponements from scheduled events. A missing listing alone does not establish cancellation.

For a manual entry, verify an edition against its organizer and programme. Check the exact venue, dates, reuse terms, duplicates and possible withdrawals. Add paired title and venue text, organizer name, ISO start, inclusive end, checked date, HTTPS references, category and a narrow title matcher in [editorial.js](../src/live/editorial.js). Review a current item daily. Remove or correct a cancelled event promptly and rebuild. Manual changes require a new site release. The display window ends at Chennai midnight after the event or 28 days from review, whichever comes first. Overlapping matching automatic events and change notices take priority. Move fixed-clock tests forward when replacing an edition. Annual festival notes are undated discovery links.

## Community review

Visitors can prepare a correction from a place story or suggest a place or programme from Discover. Include a public source and 20–800 characters of plain text. Leave out personal details and sensitive locations. The browser checks the form, rate-limits file creation and creates JSON. The default handoff is a private file transfer agreed between visitor and editor. On a [configured standalone installation](PRODUCTION.md#optional-private-review-inbox), the form offers a separate send button after file preparation. A receipt only confirms entry into review. The same journal records manual and online receipts. Always retain the download option in case of a network failure.

Keep files and the append-only journal in a private directory outside the project, site and synchronized public folders. Use one reviewer at a time. Substitute the actual pending ID and the reviewer's own rationale in these examples. Choose one decision per receipt.

```sh
node scripts/review.mjs /private/path/review.jsonl receive /private/path/chennai-suggestion.json
node scripts/review.mjs /private/path/review.jsonl list
node scripts/review.mjs /private/path/review.jsonl approve 1 "Confirmed by the venue on the review date"
node scripts/review.mjs /private/path/review.jsonl reject 2 "Cannot corroborate the proposed entrance"
```

The [review command](../scripts/review.mjs) validates size, allowed topic, catalog ID, text and evidence URL again, rejects matching normalized proposals and journals timestamps, IDs and reasons. Treat every file and URL as untrusted. No link is fetched automatically. Verify independently, check equivalent names and nearby coordinates, review translations and rights, and record accepted evidence in the source register. Approval only records a decision. Edit the relevant catalog or calendar manually and run the checks before publication. Limit access to the journal and remove incoming files according to the editor's retention policy.
