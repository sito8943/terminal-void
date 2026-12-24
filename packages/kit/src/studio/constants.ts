import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const KIT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
/** The page, built. */
export const PAGE_DIR = resolve(KIT_DIR, "dist/page");
/** What it is built from: only in the engine's repo. */
export const PAGE_SOURCE = resolve(KIT_DIR, "page");

/** The kinds of file the page has. */
export const PAGE_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
};

export const PICTURE_TYPES: Record<string, string> = {
  ".webp": "image/webp",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".avif": "image/avif",
};

/** The kinds of thing a game has pictures of. */
export const PICTURE_KINDS = ["areas", "enemies", "races", "classes", "items"] as const;
