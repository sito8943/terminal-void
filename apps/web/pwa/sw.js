// Service worker: keeps the whole game on the device, so it opens without internet.
// build.mjs fills in the game's prefix, the version and the file list.
const PREFIX = __PREFIX__;
const CACHE = PREFIX + "__VERSION__";
const FILES = __FILES__;
const PAGE = "./";

// Files in assets/ have a hash in their name, so a copy that is already here is still good. On a slow connection an update
// (or a first download that was cut) only fetches what is missing.
async function store(cache, file) {
  if (await cache.match(file)) return;
  const kept = file.startsWith("assets/") ? await caches.match(file) : undefined;
  const response = kept ?? (await fetch(file, { cache: "no-cache" }));
  if (!response.ok) throw new Error(`${file}: ${response.status}`);
  await cache.put(file, response);
}

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => Promise.all(FILES.map((file) => store(cache, file)))));
});

// A new version waits until every window with the old one is closed, or until the player says yes in the update dialog
// (ACTIVATE_MESSAGE in src/lib/pwa/constants.ts).
self.addEventListener("message", (event) => {
  if (event.data === "activate") self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith(PREFIX) && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  const wanted = request.mode === "navigate" ? PAGE : request;
  event.respondWith(
    caches
      .open(CACHE)
      .then((cache) => cache.match(wanted, { ignoreVary: true }))
      .then((kept) => kept ?? fetch(request)),
  );
});
