// App-shell cache: pages and static files are served from cache when offline.
// Patient data lives in IndexedDB, not here.
const CACHE = "shabd-saathi-v7";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
  // Audio elements (Safari) ask for byte ranges; a cached full response would break playback.
  if (req.headers.has("range")) return;
  // The clip list can change with a new version, so it is fetched fresh like a page.
  const isStatic = url.pathname !== "/voice/manifest.json" && (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/photos/") ||
    url.pathname.startsWith("/voice/") || url.pathname.startsWith("/fonts/"));
  if (isStatic) {
    // Fingerprinted files never change: cache first.
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        // Only keep good answers: a failed or missing file must not be served from cache forever.
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })),
    );
  } else {
    // Pages: network first, fall back to the cached copy when offline.
    e.respondWith(
      fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(async () => {
        const hit = await caches.match(req);
        if (hit) return hit;
        // A page that was never opened online isn't cached. Serving Home's HTML at this address would
        // show Home under the wrong URL, so send the browser to Home itself (if Home is cached).
        if (req.mode === "navigate" && url.pathname !== "/" && (await caches.match("/"))) return Response.redirect(new URL("/", self.location.origin).href, 302);
        return new Response("Offline: open Shabd Saathi once with internet first.", {
          status: 503,
          headers: { "content-type": "text/plain; charset=utf-8" },
        });
      }),
    );
  }
});
