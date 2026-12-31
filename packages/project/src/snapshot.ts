// What the studio shows of a game, as plain JSON. It knows no table by heart: any table in the data is shown.
import { FIRST_TABLES, RULES_KEY } from "./constants";
import { isRecord, valueAt } from "./json";
import { textRows } from "./texts";
import type { Dice, Editable, Found } from "./types";

const isDice = (value: unknown): value is Dice => isRecord(value) && Object.keys(value).toSorted().join() === "bonus,count,sides";

const diceText = ({ count, sides, bonus }: Dice) => (count === 0 ? `${bonus}` : `${count}d${sides}${bonus ? `${bonus > 0 ? "+" : ""}${bonus}` : ""}`);

/** A value of the data, short enough for a cell. */
export function cellText(value: unknown): string {
  if (value === undefined) return "";
  if (isDice(value)) return diceText(value);
  // A list of records keeps each one apart.
  if (Array.isArray(value)) return value.map(cellText).join(value.some((item) => isRecord(item) && !isDice(item)) ? "; " : ", ");
  if (isRecord(value)) return Object.entries(value).map(([key, inner]) => `${key}: ${isRecord(inner) && !isDice(inner) ? `{${cellText(inner)}}` : cellText(inner)}`).join(", ");
  return String(value);
}

/** The name the game's texts give to a row, if they have one. */
function nameOf(content: unknown, table: string, id: string) {
  const text = valueAt(content, [table, id]);
  if (typeof text === "string") return text;
  return isRecord(text) && typeof text.name === "string" ? text.name : "";
}

function tableOf(name: string, rows: Record<string, unknown>, content: unknown) {
  const list = Object.entries(rows).map(([id, row]) => {
    const { id: _, ...fields } = isRecord(row) ? row : { value: row };
    return { id, name: nameOf(content, name, id), fields };
  });
  const columns = [...new Set(list.flatMap((row) => Object.keys(row.fields)))];
  return { name, columns, rows: list.map(({ id, name: label, fields }) => ({ id, name: label, cells: columns.map((column) => cellText(fields[column])) })) };
}

const pairs = (values: [string, unknown][]) => values.map(([key, value]) => [key, cellText(value)]);

const order = (name: string) => (FIRST_TABLES.includes(name) ? FIRST_TABLES.indexOf(name) : FIRST_TABLES.length);

/** `data` and `look` may be missing (they didn't load): the problems say why. */
export function snapshotOf({ data, look, problems }: Found, fallbackName: string) {
  const lang = valueAt(look, ["defaultLang"]);
  const content = typeof lang === "string" ? valueAt(look, ["texts", lang, "content"]) : undefined;
  const name = valueAt(look, ["name"]);
  const entries = Object.entries(data ?? {});
  const tables = entries
    .filter((entry): entry is [string, Record<string, unknown>] => entry[0] !== RULES_KEY && isRecord(entry[1]))
    .toSorted(([a], [b]) => order(a) - order(b))
    .map(([table, rows]) => tableOf(table, rows, content));
  return {
    name: typeof name === "string" ? name : fallbackName,
    tables,
    settings: pairs(entries.filter(([, value]) => !isRecord(value))),
    rules: pairs(Object.entries(valueAt(data, [RULES_KEY]) ?? {})),
    problems: problems.map(({ level, where, message }) => ({ level, where, message })),
  };
}

/** By id, the address the page gets each file from. */
const addressed = (files: Record<string, string>, urlOf: (file: string) => string) => Object.fromEntries(Object.entries(files).map(([id, file]) => [id, urlOf(file)]));

/** By kind and id, the address the page shows each picture from. */
const addressesOf = (pictures: Editable["pictures"], pictureUrl: (file: string) => string) =>
  Object.fromEntries(Object.entries(pictures).map(([kind, files]) => [kind, addressed(files, pictureUrl)]));

/**
 * What the page can edit: every text, the data as its files have it (a table that can't be read is not there), and how the menus look (`null`
 * if look.json can't be read). `studio`: studio.json, with where the maker put each room and screen. `pictureUrl`: the address of a picture's or a song's file.
 */
export function editingOf({ look, texts, data, pictures, songs, wanted, blanksAt, icons, keepText, campOptions, hideableOptions }: Editable, studio: unknown, pictureUrl: (file: string) => string) {
  return {
    langs: Object.keys(texts),
    mainLang: valueAt(look, ["defaultLang"]) ?? null,
    data,
    places: isRecord(studio) && isRecord(studio.map) ? studio.map : null,
    credits: isRecord(look) && Array.isArray(look.credits) && look.credits.every((line) => typeof line === "string") ? (look.credits as string[]) : null,
    screenPlaces: isRecord(studio) && isRecord(studio.screens) ? studio.screens : null,
    pictures: addressesOf(pictures, pictureUrl),
    songs: addressed(songs, pictureUrl),
    texts: textRows(texts, wanted, blanksAt),
    menus: isRecord(look) ? { options: look.options ?? null, campOnly: look.campOnly ?? null, hiddenOptions: Array.isArray(look.hiddenOptions) ? look.hiddenOptions : null, autoSave: look.autoSave ?? null, layout: isRecord(look.layout) ? look.layout : null, blackScreens: Array.isArray(look.blackScreens) ? look.blackScreens : null, shadeMenuOnly: Array.isArray(look.shadeMenuOnly) ? look.shadeMenuOnly : null, songs: isRecord(look.songs) ? look.songs : null, colors: look.colors ?? {}, icons, keepText, campOptions, hideableOptions } : null,
  };
}
