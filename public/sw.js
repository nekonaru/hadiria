const CACHE = 'hadiria-v2'
const MAX_STATIC_ENTRIES = 80
const PRECACHE = [
  '/offline',
  '/logo-mark.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
]

async function trimStaticCache() {
  const cache = await caches.open(CACHE)
  const keys = await cache.keys()
  if (keys.length <= MAX_STATIC_ENTRIES) return
  for (const request of keys.slice(0, keys.length - MAX_STATIC_ENTRIES)) {
    await cache.delete(request)
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  const isHashedStatic = url.pathname.startsWith('/_next/static/')
  const isIconOrLogo =
    url.pathname.startsWith('/icons/') || url.pathname === '/logo-mark.svg'

  if (isHashedStatic || isIconOrLogo) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE)
        const cached = await cache.match(request)
        const network = fetch(request)
          .then((response) => {
            if (response.ok) {
              void cache.put(request, response.clone()).then(trimStaticCache)
            }
            return response
          })
          .catch(() => cached)
        // Hashed assets never change, so serve cache instantly. Icons and
        // the logo use stable URLs, so revalidate in the background.
        if (cached && isHashedStatic) return cached
        if (cached) {
          void network
          return cached
        }
        return network
      })(),
    )
    return
  }

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match('/offline')))
  }
})
