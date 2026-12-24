// Writes what the studio changes in the game's files.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { isRecord, setIn, valueAt } from "./json";
import type { Edit, Path } from "./types";

/** Only for the studio: where the maker put each room on the map. The game never reads it, and it may not be there yet. */
export const STUDIO_FILE = "studio.json";
const TEXTS_FILE = /^texts\/[a-z]{2,3}(-[A-Za-z]+)?\.json$/;

/** A text, a list of lines, or a table of them. */
const isText = (value: unknown): boolean => typeof value === "string" || (Array.isArray(value) && value.every((line) => typeof line === "string")) || (isRecord(value) && Object.values(value).every(isText));

/** What data/game.json says about rooms, enemies, items and classes. */
const GAME_PARTS = ["startRoom", "potionItem", "starterPotions", "starterWeapons", "titles", "shopItems", "sellValues", "renamedEnemies"];

/** By file, the places the studio can change. */
const ALLOWED: Record<string, (path: Path) => boolean> = {
  "look.json": ([part = ""]) => ["options", "campOnly", "autoSave"].includes(part),
  ...Object.fromEntries(["rooms", "areas", "scenarios", "enemies", "enemySkills", "items", "classes"].map((table) => [`data/${table}.json`, () => true])),
  "data/game.json": ([part = ""]) => GAME_PARTS.includes(part),
  [STUDIO_FILE]: ([part]) => part === "map",
};

/** An edit that is not done, with the HTTP status that says why. */
export class EditError extends Error {
  status: number;
  more: Record<string, unknown>;

  constructor(status: number, message: string, more: Record<string, unknown> = {}) {
    super(message);
    this.status = status;
    this.more = more;
  }
}

function isAllowed(edit: unknown): edit is Edit {
  if (!isRecord(edit)) return false;
  const { file, path, value } = edit;
  if (typeof file !== "string" || !Array.isArray(path) || path.length === 0 || !path.every((key) => typeof key === "string")) return false;
  if (value === undefined || !(edit.next === undefined || typeof edit.next === "string")) return false;
  if (TEXTS_FILE.test(file)) return path.length > 1 && (value === null || isText(value));
  return Object.hasOwn(ALLOWED, file) && ALLOWED[file]?.(path) === true;
}

function sourceOf(dir: string, file: string) {
  const address = join(dir, file);
  if (existsSync(address)) return readFileSync(address, "utf8");
  if (file === STUDIO_FILE) return "{}\n";
  throw new EditError(404, `There is no ${file}`);
}

/** The things of a table: `content`, the table, the id. */
const THING_DEPTH = 3;

/** Without the things that the last text was just taken out of: an empty one would still look like a thing with texts. */
function withoutEmpty(source: string, path: Path): string {
  const thing = path.slice(0, -1);
  const left = valueAt(JSON.parse(source), thing);
  if (thing.length < THING_DEPTH || !isRecord(left) || Object.keys(left).length > 0) return source;
  return withoutEmpty(setIn(source, thing, undefined), thing);
}

/** The source with one more edit in it. */
function edited(source: string, { file, path, value, was = null, next: following }: Edit) {
  let json: unknown;
  try {
    json = JSON.parse(source);
  } catch (error) {
    throw new EditError(422, `${file} has a mistake, so nothing was saved: ${error instanceof Error ? error.message : String(error)}`);
  }
  const now = valueAt(json, path) ?? null;
  if (!isDeepStrictEqual(now, was)) throw new EditError(409, `This also changed in ${file}`, { now });
  let next: string;
  try {
    next = setIn(source, path, value ?? undefined, following);
  } catch (error) {
    throw new EditError(422, `${file}: ${error instanceof Error ? error.message : String(error)}`);
  }
  // Never leave a broken file behind.
  if (!isDeepStrictEqual(valueAt(JSON.parse(next), path) ?? null, value)) throw new EditError(500, `${file} could not be changed safely, so nothing was saved`);
  return value === null && TEXTS_FILE.test(file) ? withoutEmpty(next, path) : next;
}

/**
 * All of them, in order, or none. In each one, `file` and `path`: the place. `value`: what goes there. `was`: what the page saw there, so
 * nothing written elsewhere meanwhile is lost. `next`: the key a new one goes before (at the end, without it). In both values, `null` is "nothing there".
 */
export function applyEdits(dir: string, edits: unknown) {
  if (!Array.isArray(edits) || edits.length === 0 || !edits.every(isAllowed)) throw new EditError(400, "The studio can't change that");
  const sources = new Map<string, string>();
  for (const edit of edits) sources.set(edit.file, edited(sources.get(edit.file) ?? sourceOf(dir, edit.file), edit));
  for (const [file, source] of sources) writeFileSync(join(dir, file), source);
}
