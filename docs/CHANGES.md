# Earlier workspace changes (29 December 2026)

This is the pre-expansion record. See the [current report](EXPANSION.md) for subsequent work.

## Added
- Plain-language search (zones, "near <place>", simple types).
- 6 text-only places (129 to 135): Thyagaraja Temple, Kalikambal Temple, St Mary's Co-Cathedral, Kasimedu Fishing Harbour, Ennore Creek, Ennore Railway Station.
- North Chennai collection.
- Static place pages with breadcrumbs; George Town and Tiruvottiyur pages.
- Export and import of saved places, visited places and itineraries.
- Printing of one itinerary day.
- Opening hours for Government Museum, Madras Crocodile Bank and DakshinaChitra.

## Check before deploying
- [ ] Museum hours: main site says 10:30 am to 6:30 pm, ticketing subdomain says 9:30 am to 5 pm.
- [ ] DakshinaChitra hours come from its ticket payment page; weekend closing time differs elsewhere.
- [ ] New Tamil text and names: native review.
- [ ] New place pins and descriptions (sources in `DATA_SOURCES.md`).
- [ ] Set `SITE_URL` (or use the Vercel production URL) so canonical links and the sitemap are generated.

## Changed existing tests
- `tests/unit.test.mjs`: the 6 new places are allowed without a photo or Wikidata ID and without a street route; atlas count updated.
- `tests/hosting.mjs`: sitemap now expects `place/<id>.html` URLs and 2 extra neighbourhood pages.
- New: `tests/search.test.mjs`, `tests/seo.test.mjs`.

## Verification
- `npm run check` (52 tests) and, in Chromium only, `tests/browser.mjs` passed. `tests/hosting.mjs` passed on the final code, with the installed Chromium.
- Not run: Firefox, WebKit, Node 26 (Node 22 was used).

## Known gaps
- New places have no photos or street routes.
- Most of the expansion brief is not built: live events, community submissions, planner inputs (budget, opening hours, weather), history timeline, accessibility data.
