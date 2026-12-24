// Service worker: keeps the whole game on the device, so it opens without internet.
// build.ts turns it into JavaScript and fills in the game's prefix, the version, the file list and the activate message.
import type { ACTIVATE_MESSAGE } from "../src/features/update/lib/pwa/messages";

declare const self: ServiceWorkerGlobalScope;
declare const SW_PREFIX: string;
declare const SW_VERSION: string;
declare const SW_FILES: string[];
/** ACTIVATE_MESSAGE of src/features/update/lib/pwa/messages.ts, the same text the page sends. */
declare const SW_ACTIVATE: typeof ACTIVATE_MESSAGE;

const PREFIX = SW_PREFIX;
const CACHE = PREFIX + SW_VERSION;
const FILES = SW_FILES;
const PAGE = "./";

// Files in assets/ have a hash in their name, so a copy that is already here is still good. On a slow connection an update
// (or a first download that was cut) only fetches what is missing.
async function store(cache: Cache, file: string): Promise<void> {
  if (await cache.match(file)) return;
  const kept = file.startsWith("assets/") ? await caches.match(file) : undefined;
  const response = kept ?? (await fetch(file, { cache: "no-cache" }));
  if (!response.ok) throw new Error(`${file}: ${response.status}`);
  await cache.put(file, response);
}

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => Promise.all(FILES.map((file) => store(cache, file)))));
});

// A new version waits until every window with the old one is closed, or until the player says yes in the update dialog.
self.addEventListener("message", (event) => {
  if (event.data === SW_ACTIVATE) void self.skipWaiting();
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
