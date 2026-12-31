// Writes what the studio changes in the game's files.
import { STUDIO_FILE } from "./files";
import { isRecord, sameValue, setIn, valueAt } from "./json";
import type { Edit, GameFolder, Path } from "./types";

/** Tables a game may not have: its first row creates the file. */
const OPTIONAL_FILES = ["data/stats.json", "data/checks.json", "data/damageTypes.json", "data/enemyTypes.json", "data/races.json", "data/genders.json", "data/conditions.json", "data/names.json", "data/npcs.json", "data/quests.json"];
const TEXTS_FILE = /^texts\/[a-z]{2,3}(-[A-Za-z]+)?\.json$/;

/** A text, a list of lines, or a table of them. */
const isText = (value: unknown): boolean => typeof value === "string" || (Array.isArray(value) && value.every((line) => typeof line === "string")) || (isRecord(value) && Object.values(value).every(isText));

/** What data/game.json says about rooms, enemies, items, classes and races. */
const GAME_PARTS = ["startRoom", "potionItem", "starterPotions", "starterWeapons", "titles", "shopItems", "sellValues", "renamedEnemies", "defaultRace", "defaultGender"];

/** What a stat can go on, in data/rules.json's `statFor`. */
const STAT_ROLES = ["armor", "hp", "initiative"];

/** What data/rules.json says about dice. */
const DICE_RULES = ["exploreTable", "treasureDice", "critRoll", "fumbleRoll", "fleeTarget", "spellDcBase", "restAmbushBase", "restAmbushCap", "restPerfectRoll", "restManaSides", "advantage", "concentration", "surprised"];

/** By file, the places the studio can change. */
const ALLOWED: Record<string, (path: Path) => boolean> = {
  "look.json": ([part = ""]) => ["options", "campOnly", "hiddenOptions", "layout", "autoSave", "credits", "blackScreens", "shadeMenuOnly", "songs"].includes(part),
  ...Object.fromEntries(["rooms", "areas", "scenarios", "enemies", "skills", "spells", "items", "classes", "races", "genders", "conditions", "stats", "checks", "damageTypes", "enemyTypes", "names", "npcs", "quests"].map((table) => [`data/${table}.json`, () => true])),
  "data/game.json": ([part = ""]) => GAME_PARTS.includes(part),
  // Which stat goes on armor, HP and initiative, and the dice: the other rules stay by hand.
  "data/rules.json": ([part = "", ...rest]) => (part === "statFor" ? rest.length === 1 && STAT_ROLES.includes(rest[0] ?? "") : rest.length === 0 && DICE_RULES.includes(part)),
  [STUDIO_FILE]: ([part = ""]) => ["map", "screens"].includes(part),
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

async function sourceOf(folder: GameFolder, file: string) {
  const source = await folder.read(file);
  if (source !== undefined) return source;
  if (file === STUDIO_FILE || OPTIONAL_FILES.includes(file)) return "{}\n";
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
  if (!sameValue(now, was)) throw new EditError(409, `This also changed in ${file}`, { now });
  let next: string;
  try {
    next = setIn(source, path, value ?? undefined, following);
  } catch (error) {
    throw new EditError(422, `${file}: ${error instanceof Error ? error.message : String(error)}`);
  }
  // Never leave a broken file behind.
  if (!sameValue(valueAt(JSON.parse(next), path) ?? null, value)) throw new EditError(500, `${file} could not be changed safely, so nothing was saved`);
  return value === null && TEXTS_FILE.test(file) ? withoutEmpty(next, path) : next;
}

/**
 * All of them, in order, or none. In each one, `file` and `path`: the place. `value`: what goes there. `was`: what the page saw there, so
 * nothing written elsewhere meanwhile is lost. `next`: the key a new one goes before (at the end, without it). In both values, `null` is "nothing there".
 */
export async function applyEdits(folder: GameFolder, edits: unknown) {
  if (!Array.isArray(edits) || edits.length === 0 || !edits.every(isAllowed)) throw new EditError(400, "The studio can't change that");
  const sources = new Map<string, string>();
  for (const edit of edits) sources.set(edit.file, edited(sources.get(edit.file) ?? (await sourceOf(folder, edit.file)), edit));
  for (const [file, source] of sources) await folder.write(file, source);
}
