const CACHE_NAME = 'fixly-hms-shell-v1'
const APP_SHELL_URL = new URL('./', self.registration.scope).href
const APP_SCOPE_PATH = new URL(self.registration.scope).pathname

async function cacheResponse(request, response) {
  if (!response.ok || response.type !== 'basic') return
  try {
    const cache = await caches.open(CACHE_NAME)
    await cache.put(request, response.clone())
  } catch (error) {
    console.error('Unable to cache a Fixly HMS app resource.', error)
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.add(APP_SHELL_URL)))
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => Promise.all(
        cacheNames
          .filter((cacheName) => cacheName.startsWith('fixly-hms-shell-') && cacheName !== CACHE_NAME)
          .map((cacheName) => caches.delete(cacheName)),
      ))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  const requestUrl = new URL(request.url)
  if (request.method !== 'GET' || requestUrl.origin !== self.location.origin || !requestUrl.pathname.startsWith(APP_SCOPE_PATH)) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          await cacheResponse(APP_SHELL_URL, response)
          return response
        })
        .catch(async () => (await caches.match(APP_SHELL_URL)) || Response.error()),
    )
    return
  }

  event.respondWith(
    caches.match(request).then(async (cachedResponse) => {
      if (cachedResponse) return cachedResponse
      const response = await fetch(request)
      await cacheResponse(request, response)
      return response
    }),
  )
})
