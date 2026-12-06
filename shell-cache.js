// This worker only handles the two public, static entrance documents.
const cacheName = "kanshan-entrance-BUILD_HASH";
const inFlight = new Map();

function keyFor(href) {
  const url = new URL(href, self.location.origin);
  if (url.origin !== self.location.origin || !["/", "/index.html", "/studio.html"].includes(url.pathname)) return null;
  const key = new URL(url.pathname === "/studio.html" ? "/studio.html" : "/", self.location.origin);
  if (url.searchParams.has("v")) key.searchParams.set("v", url.searchParams.get("v"));
  return key.href;
}
async function loadShell(key) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(key);
  if (cached) return new Response(cached.body, {headers:cached.headers, status:cached.status});
  if (!inFlight.has(key)) {
    inFlight.set(key, (async () => {
      const response = await fetch(key);
      if (response.ok && !response.redirected && response.headers.get("Content-Type")?.includes("text/html")) {
        const copy = response.clone();
        try { await cache.put(key, copy); } catch {}
      }
      return response;
    })().finally(() => inFlight.delete(key)));
  }
  return (await inFlight.get(key)).clone();
}
self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil((async () => {
  for (const name of await caches.keys()) {
    if (name.startsWith("kanshan-entrance-") && name !== cacheName) await caches.delete(name);
  }
  await self.clients.claim();
})()));
self.addEventListener("message", event => {
  if (event.data !== "remember-entrance" || !event.source?.url) return;
  const key = keyFor(event.source.url);
  if (key) event.waitUntil(loadShell(key).catch(() => {}));
});
self.addEventListener("fetch", event => {
  if (event.request.mode !== "navigate" || event.request.method !== "GET") return;
  const key = keyFor(event.request.url);
  if (key) event.respondWith(loadShell(key).catch(() => fetch(event.request)));
});
