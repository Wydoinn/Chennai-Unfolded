# Release verification

Run these checks from a clean [Chennai Unfolded](../README.md) source directory with Node.js 26. The application ships with prepared media. No graphics or video tools are needed for release verification.

## Automated checks

```sh
npm ci --include=dev
npm run check
npx playwright install chromium firefox webkit
npm run qa
```

Use the default browser settings for this suite. The Live tests expect weather and city updates to be enabled in the build. A separate hosting test builds its own disabled configuration. If the distribution needs different build flags, rebuild and run the [production probes](PRODUCTION.md#verify-the-running-service) against that release.

| Stage | What to verify |
| --- | --- |
| Unit and release checks | Catalog relationships, date boundaries, bilingual text, URL handling, cache recovery, documentation and distribution files |
| Asset verification | [Manifest](../data/assets.json) hashes, media dimensions, licenses and source records match the checked-in files |
| Production smoke test | Home, health, API, static file boundaries, HTTP headers, compression, byte ranges and shutdown |
| Browser tests | Navigation, audio, film, offline mode, maps, plans, language switching, keyboard use, contrast, city updates and installation upgrades |

The [browser runner](../tests/qa.mjs) starts the production server on a loopback port and stops it on completion. The tests use controlled publisher responses and clocks for schedule changes and expiry. The tests do not run a production publisher schedule. Browser views may request external map tiles or environmental data. Screenshots and reports go under `test-results/`. Review any incomplete accessibility checks manually.

For local review on a machine with enough memory, `QA_JOBS=4 npm run qa` runs up to four separate browser suites at once. The default runs them serially. Keep the production build unchanged while the suites run. Run performance measurements separately.

For a focused test, start the default production build with `npm start` in another terminal and run one of the following commands. Set `BASE` to the application URL with its trailing slash for a different port.

| Command | Coverage |
| --- | --- |
| `node tests/refresh.mjs` | New events, schedule changes, cancellations, failure recovery, Tamil search and year-end expiry |
| `node tests/discovery.mjs` | Bilingual areas and photo trails, Metro facility filters, scoped maps, mixed-traffic cycle trace, bus references, corrections, backup restore, calendar export, offline pages and bus lookup, and narrow layouts |
| `node tests/inbox.mjs` | Standalone Chromium opt-in submission to a temporary journal, no upload on preparation and no public readback |
| `node scripts/check-links.mjs` | Optional external reference checks. Record any remaining URLs in the [link review](IMAGERY.md#link-review) after a separate source check |
| `node tests/history.mjs` | Historical map, offline comparison and time-limited access notices |
| `node tests/catalog.mjs` | All bilingual stories, offline image decoding, first-load image failures in both sizes, Tamil gallery reflow and route connectivity |
| `node tests/city-film.mjs` | Film controls, scene changes and fallback paths |
| `node tests/hosting.mjs` | Subdirectory deployment, metadata, service settings and offline navigation on a temporary preview |
| `node tests/map-update.mjs` | Replacement of an installed build with an open map on a temporary preview |

## Manual review

1. Open Home on a phone and a desktop. Change language, light and motion settings. Check that the film pauses, scrubs and exits, and that sound stops when leaving Home.
2. Use keyboard navigation and a screen reader. Check focus after closing dialogs and confirm that controls remain reachable in Tamil, at increased zoom and in landscape orientation.
3. View a landmark, save it and copy a trip link into a second browser profile. Confirm that opening a preview preserves personal plans.
4. Open Live. Check source links, verification times and the publication dates of civic reports. Compare a current event with the organizer’s page. Disconnect and reconnect, then inspect stale labels and recovery.
5. Reopen the guide offline after installation. Check the local map and a saved day. Verify that a reconnect retrieves the latest guide without losing stored choices.

### Journey review

- At 390 and 1440 pixels, check both languages and the light, dark and static modes. Check the same links at 320 pixels, including a shared story and a populated plan. Watch for a clipped street, title or button.
- Check the coast, street, historical divider and Park Town in a recording. Use the light controls, then interrupt a jump with manual input. With motion enabled on a tall desktop, scroll through the four lights. With motion reduced, use every year directly.
- In Time Travel, use a pointer, arrow keys and a touch swipe to change eras. Check the URL, Back, map divider and source links. Open the menu and a story with the keyboard and check focus return with Escape.
- Reorder stops. Check the saved itinerary after reloading. Verify the dated model in Live with the controlled fixture, then block the weather requests and check the status and retry control.
- Report a cold foreground page and the separate service worker installation. Include the observer window, screen emulation, long tasks and whether a physical device was tested. See the [redesign measurements](DESIGN_DECISIONS.md).

## Optional performance and media work

With the production server on port 4173, run `node scripts/profile.mjs` for Chromium loading, GPU, frame and cache measurements. Run `node scripts/walkthrough.mjs` to record a silent walkthrough with FFmpeg and an H.264 encoder. The output is local review material. Keep it out of source and deployment archives. Compare performance on the same device, browser and network profile.

Before public distribution, follow the [packaging checklist](PRODUCTION.md#sharing-the-source) and retain the [credits](DATA_SOURCES.md#distribution-notices).
