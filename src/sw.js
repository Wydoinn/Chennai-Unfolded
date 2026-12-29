// The production build supplies a content-addressed manifest of first-party assets.
const root = new URL(self.registration.scope)
const prefix = 'chennai-unfolded:' + root.pathname + ':'
// Retire previous installations only within this guide's scope.
const ownedPrefixes = [prefix, 'chennai-scape:' + root.pathname + ':', 'chennai-ula:' + root.pathname + ':']
const current = prefix + '__VERSION__'
const files = __SHELL__
const absolute = (file) => new URL(file, root).href
const shell = new Set(files.map(absolute))
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(current)
      .then((cache) =>
        cache.addAll([...shell].map((url) => new Request(url, { cache: 'no-cache', priority: 'low' }))),
      )
      // An open guide tab must not pin a previous build indefinitely.
      .then(() => self.skipWaiting()),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys
          .filter((k) => k !== current && ownedPrefixes.some((key) => k.startsWith(key)))
          .map((key) => caches.delete(key)),
      )
      await self.clients.claim()
    })(),
  )
})
// A connected tab may still be running JS loaded before a deployment.
self.addEventListener('message', (event) => {
  if (event.data?.type === 'check-entry' && event.source && !shell.has(event.data.entry))
    event.source.postMessage({ type: 'new-guide' })
})
self.addEventListener('fetch', (event) => {
  const req = event.request,
    url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== root.origin || !url.pathname.startsWith(root.pathname)) return
  const path = url.pathname.slice(root.pathname.length)
  const navigation = req.mode === 'navigate' && (path === '' || path === 'index.html')
  const file = navigation ? absolute('index.html') : url.href
  const photo = /^images\/places\/atlas-[a-z-]+\.webp$/.test(path) && !url.search
  const guide = /^(?:area|collection|place)\/[a-zA-Z-]+\.(?:html|css)$/.test(path) && !url.search
  if (!shell.has(file) && !photo && !guide) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(current)
      // Revalidate the entry point even when an older tab still controls navigation.
      // Keep the installed HTML paired with its scripts if the server is unreachable.
      if (navigation) {
        try {
          const page = await fetch(req, { cache: 'no-cache' })
          if (page.ok && page.headers.get('content-type')?.includes('text/html')) return page
        } catch {
          /* use the last complete installation */
        }
        return (await cache.match(file)) || Response.error()
      }
      const cached = await cache.match(file)
      if (cached) return cached
      try {
        const response = await fetch(req)
        if (
          (photo || guide) &&
          response.ok &&
          !response.redirected &&
          response.headers
            .get('content-type')
            ?.includes(photo ? 'image/webp' : path.endsWith('.css') ? 'text/css' : 'text/html')
        ) {
          try {
            await cache.put(file, response.clone())
          } catch {
            /* quota exhausted */
          }
        }
        return response
      } catch {
        if (photo)
          return (
            (await cache.match(absolute('images/thumbs/' + path.slice('images/places/atlas-'.length)))) ||
            Response.error()
          )
        return Response.error()
      }
    })(),
  )
})
