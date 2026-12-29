# Production and operations

[Chennai Unfolded](../README.md) runs as a built browser application and a small Node server. Choose Vercel for on-demand updates or a persistent Node process for unattended polling. Only the built website belongs in the public document root. The build and the runtime can run in separate directories.

## Deploy on Vercel

1. From the repository root, run `npm ci --include=dev` and `npm run check`. Commit the changes including [vercel.json](../vercel.json), [api](../api/), [server](../server/) and the lockfile. Push the reviewed release to `main` on GitHub.
2. Open [New Project](https://vercel.com/new), select your intended team and connect GitHub if needed. Import `Wydoinn/Chennai-Unfolded`. Confirm the production branch is `main`, the root directory is `./` and the framework is Vite.
3. Keep the repository settings. The install command is `npm ci --include=dev`, the build command is `npm run check` and the output directory is `dist`. The package selects Node.js 26.x. Vercel serves the built files and runs the functions in Mumbai. Leave the start command unset.
4. Click **Deploy**. No manual environment variables, database, API keys or cron setup are needed for the default guide. The production build uses Vercel’s [production hostname](https://vercel.com/docs/environment-variables/system-environment-variables#vercel_project_production_url) for the sitemap and sharing image. To use a custom domain, add it under **Settings → Domains**, follow Vercel’s DNS instructions, set `SITE_URL` for Production to its full HTTPS URL with a trailing slash and redeploy.
5. Open the assigned HTTPS address. Test a Tamil search, save a place, load the map and reload `/?view=live`. Check **Sources and refresh status** after the first refresh. Replace the example host below with the deployed domain.

```sh
site=https://your-project.vercel.app
curl -fsS "$site/healthz"
curl -fsS "$site/api/updates" | node -e 'console.table(JSON.parse(require("node:fs").readFileSync(0, "utf8")).publishers)'
curl -fsSI "$site/sw.js"
curl -fsS "$site/robots.txt"
```

Expect `{"status":"ok"}`, a table of publisher statuses, `Cache-Control: no-cache` on the worker and the correct sitemap URL. Open `/sitemap.xml` and check its domain. The health probe checks function availability independently of external publishers. If the API returns HTML, check the root directory and remove catch-all dashboard rewrites. If a build or function fails, inspect the deployment’s build logs or project runtime logs.

### Live on Vercel

[Live](../server/vercel.js) refreshes due sources when a visitor requests updates. Cold requests can return partial results after 2.6 seconds. [waitUntil](https://vercel.com/docs/functions/functions-api-reference/vercel-functions-package#waituntil) lets the remaining work finish within the function timeout. [Runtime Cache](https://vercel.com/docs/runtime-cache) shares validated snapshots and retry times across instances. Entries can be evicted and simultaneous cold starts may repeat a check. The original verification time still controls expiry. No publisher checks run during idle periods. For continuous polling without visitors, use the standalone Node deployment below.

Keep `HOST`, `PORT` and `CITY_CACHE_DIR` unset on Vercel. See the settings table below for optional service switches. Review [provider terms](DATA_SOURCES.md#live-publishers) before public use.

After [Git integration](https://vercel.com/docs/git), use a branch preview to test changes before merging to `main`. For a broken release, select the last working production deployment in **Deployments** and use [Instant Rollback](https://vercel.com/docs/instant-rollback). Recheck the probes and a previously opened tab. After fixing the issue, promote the verified replacement to resume automatic production updates.

## Build a release

Use Node.js 26 and the committed lockfile. Run the following from the project root with the public origin supplied by the host or CI environment.

```sh
npm ci --include=dev
npm run check
```

The check verifies source files and bundled assets, builds the application and runs the [production HTTP test](../tests/production.mjs) on a temporary loopback port with publisher collection disabled. For the [browser suite](REVIEW.md), install the browser engines and run `npm run qa` against the default build. Supply site-specific settings when producing the final build.

The build reports the sizes of the map and film chunks. These are loaded on demand. Compare actual transfers with the [profiling tools](REVIEW.md#optional-performance-and-media-work) when changing them.

| Setting | When to set it | Effect |
| --- | --- | --- |
| `SITE_URL` | Build process | Optional public HTTPS directory URL ending in `/`. Enables the sitemap and absolute social image URL. |
| `VITE_WEATHER` | Build | Set to `off` to disable Open-Meteo weather and air quality. |
| `VITE_UPDATES` | Build | Set to `off` to disable calendar, local reports and Metro requests in the browser. Inherits the weather setting when omitted. |
| `CITY_UPDATES` | Server startup | Defaults to on. Set to `off` to prevent server-side publisher requests, including background refresh. |
| `CITY_CACHE_DIR` | Server startup | Defaults to `.cache/city`. Use a writable persistent directory outside the public root to preserve valid snapshots between releases. |
| `HOST` | Server startup | Listening address. Defaults to `0.0.0.0`. |
| `PORT` | Server startup | Defaults to `4173`. Use a fixed port behind a proxy or the port assigned by the hosting platform. |

The two `VITE_` flags are public browser settings. Set them in the build environment or a local Vite environment file. Pass `SITE_URL` directly to the build process. Pass `HOST`, `PORT`, `CITY_UPDATES` and `CITY_CACHE_DIR` directly to the server process. The production start command reads the process environment. It does not load a local `.env` file. [Example settings](../.env.example) are provided. No secret belongs in a browser setting.

For example, to retain local and Metro updates while disabling the weather provider, run

```sh
VITE_WEATHER=off VITE_UPDATES=on npm run check
```

Rebuild after changing any build setting. Review the [Live data sources](DATA_SOURCES.md#live-publishers) before enabling external services.

## Publish the Node application

Build once with the intended site URL and public settings. For a standalone runtime, copy the following files from the same release.

- The complete `dist/` directory, including precompressed variants, the service worker, licenses and routing data
- The complete `server/` directory
- `scripts/serve.mjs` and `scripts/headers.mjs`
- `package.json` and `package-lock.json`

Keep the directory structure intact. Run these commands from the release root. A runtime-only distribution already contains the compiled website and needs no development dependencies.

```sh
npm ci --omit=dev
NODE_ENV=production npm start
```

Use a process supervisor to restart the server if it exits. Run as an unprivileged account with read access to the release and write access to the private cache. Keep one refresh process per deployment. Each server runs its own publisher schedule. Choose a dedicated persistent `CITY_CACHE_DIR` outside the release directory. Do not expose that directory through the web server. When migrating a cache, preserve its original verification times. If the directory is read-only the scheduler falls back to memory. No database, scheduled build or external scheduler is needed.

When a reverse proxy runs on the same machine, bind the server to loopback with `HOST=127.0.0.1`. Terminate HTTPS at the host or proxy. Route page requests, assets, `/healthz`, `/api/updates` and `/api/calendar` to the same release. The server reads its asset index at startup. Restart it when changing releases. Leave the API outside any proxy or CDN response cache. Check the [publisher status fields](CITY_UPDATES.md#verification-and-maintenance) in addition to monitoring process health.

The client settings and server collection switch are independent. To stop all scheduled publisher traffic set `CITY_UPDATES=off` at runtime. To omit all Live data requests from the browser also set both `VITE_` flags to `off` at build time. The interactive map uses a separate tile service.

## Optional private review inbox

The default is file-only review. For a standalone, single-process Node service with persistent private storage, the optional [intake handler](../server/inbox.js) writes pending items into `review.jsonl`. It never publishes them. See [community review](CITY_UPDATES.md#community-review) for decisions and evidence handling. Static hosting and the bundled Vercel functions continue to use file review. No credentials, remote database or mail provider are needed.

1. Include `src/catalog/`, `src/shared/submission.js` and `scripts/review.mjs` in the private Node release for the optional validator and review CLI. Serve only `dist/`. Create a dedicated private directory, mode 0700, owned by the server account, outside the application, web roots and shared drives. Set `REVIEW_DIRECTORY` to its absolute path and `REVIEW_ORIGIN` to the exact HTTPS site origin without a trailing slash. Local HTTP works only on loopback. Restart the Node process. Leave both variables unset to disable online intake.
2. Forward the original Origin header and body length through the HTTPS proxy. Disable caching and body logging on `/api/suggestions`. The health probe indicates `"review": true` when enabled. It never returns queue contents. Use an isolated test instance for trial receipts.
3. Allow same-origin JSON POST requests up to 8,000 bytes. The handler accepts at most eight attempts per remote socket address and 60 in total per one-minute window, in memory. A proxy can cause users to share the same address. Rate-limit there as well. Origin checks and a hidden field alone cannot stop scripted spam.
4. HTTP 202 also covers a normalized duplicate. A 429 indicates throttling. A 503 can mean a journal over 4 MB or a storage or permissions problem. Keep the journal private, mode 0600. Back it up according to the editorial retention policy. Stop intake before rotating or editing the journal, importing offline files or making decisions with the CLI. Do not run concurrent writers. Keep each archive with its receipts and decisions.

## Verify the running service

```sh
curl -i http://127.0.0.1:4173/healthz
curl -I http://127.0.0.1:4173/sw.js
curl -i http://127.0.0.1:4173/api/updates
```

| Probe | Expected result |
| --- | --- |
| `GET /healthz` or `HEAD /healthz` | HTTP 200 with `Cache-Control: no-store`. GET returns `{"status":"ok"}`. This check is independent of outside publishers. |
| `GET /` and `GET /sw.js` | Revalidating cache policy. Hashed scripts and styles under `/assets/` can be cached for one year. Missing files return a noncacheable 404. |
| `GET /api/updates` | HTTP 200 with no-store JSON. Inspect individual publisher status and timestamps, including partial results during startup. See [refresh rules](CITY_UPDATES.md). |
| `GET /api/calendar` | Compatibility endpoint for previous clients. A JSON array and `X-Feed-Checked` on success. A 503 with an empty array means no recent upstream response was available. An HTML response points to a host rewrite. |
| `/?view=live` | Check timestamps, weather, air quality and events independently in the browser. Confirm the rest of the page remains usable if one feed fails. |

Keep the [response headers](../scripts/headers.mjs) and support video byte ranges. Route files under `routes/*.bin` already contain gzip bytes that the application decompresses. Serve those bytes unchanged. Use a host that negotiates the `.br` and `.gz` variants for text assets.

## Switch releases and roll back

Start the new release separately, verify its health and open Home, City map and Live. Switch traffic after those checks pass. Keep old hashed assets available during the transition for open tabs. The Node server stops accepting connections on SIGTERM or SIGINT and allows active transfers up to 15 seconds to finish.

If a release fails, route traffic back to the previous complete build, including its matching `index.html` and `sw.js`. Check an existing tab and a new browser session. Preserve saved plans and bookmarks.

## Static hosting and on-demand updates

A static host can publish only `dist/`, including under a subdirectory. Configure the public URL with that path at build time. Mount the named `updates` export of the [Node handler](../server/local.js) at `api/updates` under the same base for on-demand updates. A persistent Node process provides background refresh. A static-only deployment retains publisher links and marks updates unavailable. Vercel and the standalone server both provide a health route.

The repository’s [hosting test](../tests/hosting.mjs) covers a subdirectory, disabled services, search metadata, the worker scope and offline navigation. The [update test](../tests/map-update.mjs) covers replacing a build while a map is open.

## Sharing the source

Share a clean source tree with the [README](../README.md), `package.json`, `package-lock.json`, build and lint configuration, `index.html`, `.env.example`, version and Git settings, and the complete `api/`, `server/`, `data/`, `docs/`, `media/`, `public/`, `scripts/`, `src/` and `tests/` directories.

1. Stop any server using that directory. Save staged work elsewhere, then run `npm run clean -- --fresh`. The command leaves personal environment files and virtual environments intact.
2. Exclude local settings, credentials, private keys, virtual environments, previous releases, editor settings, caches and reports. A ZIP utility may ignore [.gitignore](../.gitignore), so inspect the archive itself.
3. Retain the [distribution notices](DATA_SOURCES.md#distribution-notices) and check publication rights for any additions. Retain the [project license](../LICENSE).
4. Extract the archive into an empty directory and repeat the [release checks](REVIEW.md#automated-checks). Keep generated dependencies and test evidence out of the final source archive.
