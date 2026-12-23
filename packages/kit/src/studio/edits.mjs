// Writes what the studio changes in the game's files.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { setIn, valueAt } from "./json.mjs";

/** Only for the studio: where the maker put each room on the map. The game never reads it, and it may not be there yet. */
export const STUDIO_FILE = "studio.json";
const TEXTS_FILE = /^texts\/[a-z]{2,3}(-[A-Za-z]+)?\.json$/;

const isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
/** A text, a list of lines, or a table of them. */
const isText = (value) => typeof value === "string" || (Array.isArray(value) && value.every((line) => typeof line === "string")) || (isRecord(value) && Object.values(value).every(isText));

/** By file, the places the studio can change. */
const ALLOWED = {
  "look.json": ([part]) => ["options", "campOnly", "autoSave"].includes(part),
  "data/rooms.json": () => true,
  "data/game.json": (path) => path.length === 1 && path[0] === "startRoom",
  [STUDIO_FILE]: ([part]) => part === "map",
};

/** An edit that is not done, with the HTTP status that says why. */
export class EditError extends Error {
  constructor(status, message, more = {}) {
    super(message);
    this.status = status;
    this.more = more;
  }
}

function isAllowed(edit) {
  if (!isRecord(edit)) return false;
  const { file, path, value } = edit;
  if (typeof file !== "string" || !Array.isArray(path) || path.length === 0 || !path.every((key) => typeof key === "string")) return false;
  if (value === undefined) return false;
  if (TEXTS_FILE.test(file)) return path.length > 1 && (value === null || isText(value));
  return Object.hasOwn(ALLOWED, file) && ALLOWED[file](path);
}

function sourceOf(dir, file) {
  const address = join(dir, file);
  if (existsSync(address)) return readFileSync(address, "utf8");
  if (file === STUDIO_FILE) return "{}\n";
  throw new EditError(404, `There is no ${file}`);
}

/** The source with one more edit in it. */
function edited(source, { file, path, value, was = null }) {
  let json;
  try {
    json = JSON.parse(source);
  } catch (error) {
    throw new EditError(422, `${file} has a mistake, so nothing was saved: ${error.message}`);
  }
  const now = valueAt(json, path) ?? null;
  if (!isDeepStrictEqual(now, was)) throw new EditError(409, `This also changed in ${file}`, { now });
  let next;
  try {
    next = setIn(source, path, value ?? undefined);
  } catch (error) {
    throw new EditError(422, `${file}: ${error.message}`);
  }
  // Never leave a broken file behind.
  if (!isDeepStrictEqual(valueAt(JSON.parse(next), path) ?? null, value)) throw new EditError(500, `${file} could not be changed safely, so nothing was saved`);
  return next;
}

/**
 * All of them, in order, or none. In each one, `file` and `path`: the place. `value`: what goes there. `was`: what the page saw there, so
 * nothing written elsewhere meanwhile is lost. In both, `null` is "nothing there".
 */
export function applyEdits(dir, edits) {
  if (!Array.isArray(edits) || edits.length === 0 || !edits.every(isAllowed)) throw new EditError(400, "The studio can't change that");
  const sources = new Map();
  for (const edit of edits) sources.set(edit.file, edited(sources.get(edit.file) ?? sourceOf(dir, edit.file), edit));
  for (const [file, source] of sources) writeFileSync(join(dir, file), source);
}
