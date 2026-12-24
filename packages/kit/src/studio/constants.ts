import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const KIT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
/** The page, built. */
export const PAGE_DIR = resolve(KIT_DIR, "dist/page");
/** What it is built from: only in the engine's repo. */
export const PAGE_SOURCE = resolve(KIT_DIR, "page");

/** Shown first, in this order. A table the engine adds later is shown after them without being named here. */
export const FIRST_TABLES = ["areas", "scenarios", "rooms", "enemies", "enemySkills", "classes", "spells", "skills", "items"];

/** Not content: the numbers of the rules get their own part. */
export const RULES_KEY = "rules";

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
