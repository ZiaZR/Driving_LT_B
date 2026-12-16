/* Šviesa service worker: offline app shell.
 * - install: caches index.html and every asset it references
 * - navigations: network first (fresh deploys win), cached shell when offline
 * - hashed build files (/assets/): cache first — their names change whenever they change
 * - everything else (manifest, icons, favicon): network first, cached copy only when offline
 * - after each successful navigation, build files no longer referenced are pruned
 */
// v2: v1 served the manifest and icons cache-first forever, so the old app name stuck
const CACHE = 'sviesa-shell-v2'

const assetsIn = (html) => [...html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)].map((m) => new URL(m[1], self.registration.scope).href)

async function cacheShell(response) {
  const cache = await caches.open(CACHE)
  const html = await response.clone().text()
  await cache.put(new URL('./', self.registration.scope).href, response)
  const assets = assetsIn(html)
  await Promise.all(assets.map((url) => cache.match(url).then((hit) => hit || cache.add(url).catch(() => undefined))))
  const keep = new Set(assets)
  for (const req of await cache.keys()) if (req.url.includes('/assets/') && !keep.has(req.url)) await cache.delete(req)
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    fetch(new URL('./', self.registration.scope).href, { cache: 'no-store' })
      .then(cacheShell)
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) event.waitUntil(cacheShell(res.clone()))
          return res
        })
        .catch(() => caches.match(new URL('./', self.registration.scope).href)),
    )
    return
  }

  const store = (res) => {
    if (res.ok && res.type === 'basic') {
      const copy = res.clone()
      event.waitUntil(caches.open(CACHE).then((c) => c.put(req, copy)))
    }
    return res
  }

  if (new URL(req.url).pathname.includes('/assets/')) {
    event.respondWith(caches.match(req).then((hit) => hit || fetch(req).then(store)))
    return
  }

  event.respondWith(
    fetch(req)
      .then(store)
      .catch(() => caches.match(req)),
  )
})
