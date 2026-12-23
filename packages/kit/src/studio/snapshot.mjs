// What the studio shows of a game, as plain JSON. It knows no table by heart: any table in the data is shown.
import { FIRST_TABLES, RULES_KEY } from "./constants.mjs";
import { textRows } from "./texts.mjs";

const isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);

const isDice = (value) => isRecord(value) && Object.keys(value).sort().join() === "bonus,count,sides";

const diceText = ({ count, sides, bonus }) => (count === 0 ? `${bonus}` : `${count}d${sides}${bonus ? `${bonus > 0 ? "+" : ""}${bonus}` : ""}`);

/** A value of the data, short enough for a cell. */
export function cellText(value) {
  if (value === undefined) return "";
  if (isDice(value)) return diceText(value);
  // A list of records keeps each one apart.
  if (Array.isArray(value)) return value.map(cellText).join(value.some((item) => isRecord(item) && !isDice(item)) ? "; " : ", ");
  if (isRecord(value)) return Object.entries(value).map(([key, inner]) => `${key}: ${isRecord(inner) && !isDice(inner) ? `{${cellText(inner)}}` : cellText(inner)}`).join(", ");
  return String(value);
}

/** The name the game's texts give to a row, if they have one. */
function nameOf(content, table, id) {
  const text = content?.[table]?.[id];
  if (typeof text === "string") return text;
  return typeof text?.name === "string" ? text.name : "";
}

function tableOf(name, rows, content) {
  const list = Object.entries(rows).map(([id, row]) => {
    const { id: _, ...fields } = isRecord(row) ? row : { value: row };
    return { id, name: nameOf(content, name, id), fields };
  });
  const columns = [...new Set(list.flatMap((row) => Object.keys(row.fields)))];
  return { name, columns, rows: list.map(({ id, name, fields }) => ({ id, name, cells: columns.map((column) => cellText(fields[column])) })) };
}

const order = (name) => (FIRST_TABLES.includes(name) ? FIRST_TABLES.indexOf(name) : FIRST_TABLES.length);

/** `data` and `look` may be missing (they didn't load): the problems say why. */
export function snapshotOf({ data, look, problems }, fallbackName) {
  const content = look?.texts?.[look.defaultLang]?.content;
  const entries = Object.entries(data ?? {});
  const tables = entries
    .filter(([name, value]) => name !== RULES_KEY && isRecord(value))
    .sort(([a], [b]) => order(a) - order(b))
    .map(([name, rows]) => tableOf(name, rows, content));
  const pairs = (values) => values.map(([name, value]) => [name, cellText(value)]);
  return {
    name: look?.name ?? fallbackName,
    tables,
    settings: pairs(entries.filter(([, value]) => !isRecord(value))),
    rules: pairs(Object.entries(data?.[RULES_KEY] ?? {})),
    problems: problems.map(({ level, where, message }) => ({ level, where, message })),
  };
}

const idsOf = (table) => (isRecord(table) ? Object.keys(table) : []);

/** The rooms as their file has them, and what can go in one. `null` if they can't be read. `places`: where each one was put. */
function mapOf({ rooms, scenarios, areas, features, enemies, game }, places) {
  if (!isRecord(rooms) || !isRecord(scenarios) || !isRecord(game)) return null;
  return {
    rooms,
    scenarios,
    areas: idsOf(areas),
    features: idsOf(features),
    bosses: idsOf(enemies).filter((id) => enemies[id]?.boss === true),
    startRoom: game.startRoom ?? null,
    places: isRecord(places) ? places : null,
  };
}

/** What the page can edit: every text, the map, and how the menus look (`null` if look.json can't be read). */
export function editingOf({ look, texts, data, wanted, blanksAt, icons, keepText, campOptions }, places) {
  return {
    langs: Object.keys(texts),
    mainLang: look?.defaultLang ?? null,
    map: mapOf(data, places),
    texts: textRows(texts, wanted, blanksAt),
    menus: look ? { options: look.options ?? null, campOnly: look.campOnly ?? null, autoSave: look.autoSave ?? null, colors: look.colors ?? {}, icons, keepText, campOptions } : null,
  };
}
