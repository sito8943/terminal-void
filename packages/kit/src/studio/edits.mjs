// Writes what the studio changes in the game's files.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { setIn, valueAt } from "./json.mjs";

const TEXTS_FILE = /^texts\/[a-z]{2,3}(-[A-Za-z]+)?\.json$/;
const LOOK_FILE = "look.json";
/** What the studio can change of the look. */
const LOOK_PARTS = ["options", "campOnly", "autoSave"];

/** An edit that is not done, with the HTTP status that says why. */
export class EditError extends Error {
  constructor(status, message, more = {}) {
    super(message);
    this.status = status;
    this.more = more;
  }
}

const isText = (value) => typeof value === "string" || (Array.isArray(value) && value.every((line) => typeof line === "string"));

function isAllowed({ file, path, value }) {
  if (typeof file !== "string" || !Array.isArray(path) || path.length === 0 || !path.every((key) => typeof key === "string")) return false;
  if (value === undefined) return false;
  if (file === LOOK_FILE) return LOOK_PARTS.includes(path[0]);
  return TEXTS_FILE.test(file) && path.length > 1 && (value === null || isText(value));
}

/**
 * `file`, `path`: the place. `value`: what goes there. `was`: what the page saw there, so nothing written elsewhere meanwhile is lost.
 * In both, `null` is "nothing there".
 */
export function applyEdit(dir, edit) {
  if (typeof edit !== "object" || edit === null || !isAllowed(edit)) throw new EditError(400, "The studio can't change that");
  const { file, path, value, was = null } = edit;
  const address = join(dir, file);
  if (!existsSync(address)) throw new EditError(404, `There is no ${file}`);
  const source = readFileSync(address, "utf8");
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
  writeFileSync(address, next);
}
