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

// A player asks for a song in parts (Safari plays nothing without that): the part is cut from the kept copy.
async function partOf(kept: Response, range: string): Promise<Response> {
  const [, from = "", to = ""] = /^bytes=(\d*)-(\d*)$/.exec(range) ?? [];
  if (from === "" && to === "") return kept;
  const bytes = await kept.arrayBuffer();
  const start = from === "" ? Math.max(0, bytes.byteLength - Number(to)) : Number(from);
  const end = from === "" || to === "" ? bytes.byteLength - 1 : Math.min(Number(to), bytes.byteLength - 1);
  if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${bytes.byteLength}` } });
  const headers = new Headers(kept.headers);
  headers.set("Content-Range", `bytes ${start}-${end}/${bytes.byteLength}`);
  headers.set("Content-Length", String(end - start + 1));
  return new Response(bytes.slice(start, end + 1), { status: 206, headers });
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  const wanted = request.mode === "navigate" ? PAGE : request;
  event.respondWith(
    caches
      .open(CACHE)
      .then((cache) => cache.match(wanted, { ignoreVary: true }))
      .then((kept) => {
        if (!kept) return fetch(request);
        const range = request.headers.get("range");
        return range === null ? kept : partOf(kept, range);
      }),
  );
});
