import { WORDS } from "@/lang/words";
import { idsOf } from "./data";
import { addressOf, INSIDE, type OpenPlace } from "./routes";
import { nameIn } from "./texts";
import { THING_TABLES } from "./things";
import type { Editing, ViewId } from "./types";

/** Somewhere to go: a part of the studio, or one thing open in it. */
export interface Place {
  address: string;
  /** What the maker writes to get there: `enemies/slime`. */
  typed: string;
  name: string;
  /** Its id, or the part's own for a part. */
  id: string;
}

export interface Crumb {
  label: string;
  address: string;
}

/** What the maker writes for a place. */
export const typedOf = ({ view, item }: OpenPlace): string => (item === undefined ? view : `${view}/${item}`);

type Source = Pick<Editing, "data" | "texts" | "lang">;

/** The name of what is open in a part, when that part has names for its things. */
const itemName = ({ texts, lang }: Source, view: ViewId, item: string): string => {
  if (view === "map") return nameIn(texts, lang, "rooms", item);
  if (view === "screens") return WORDS.screens.names[item] ?? item;
  return (THING_TABLES as readonly string[]).includes(view) ? nameIn(texts, lang, view, item) : item;
};

/** Every part, then each thing of those that have things (and the rooms of the map), in the order the studio shows them. */
export function addressesOf(source: Source): Place[] {
  const views = (Object.keys(WORDS.views) as ViewId[]).map((view): Place => ({ address: addressOf(view), typed: view, name: WORDS.views[view], id: view }));
  const tables: readonly (readonly [ViewId, string])[] = [["map", "rooms"], ...THING_TABLES.map((table) => [table, table] as const)];
  const things = tables.flatMap(([view, table]) =>
    idsOf(source.data[table]).map((id): Place => ({ address: addressOf(view, id), typed: typedOf({ view, item: id }), name: itemName(source, view, id), id })),
  );
  const screens = Object.keys(WORDS.screens.names).map((id): Place => ({ address: addressOf("screens", id), typed: typedOf({ view: "screens", item: id }), name: itemName(source, "screens", id), id }));
  return [...views, ...things, ...screens];
}

/** The places that have what was written in their name, their id or their address: those that start with it first, then the others, each group in its order. */
export function suggest(places: readonly Place[], text: string, limit = 10): Place[] {
  const wanted = text.trim().toLowerCase().replace(/^\/+/, "");
  if (wanted === "") return places.slice(0, limit);
  const rank = ({ name, id, typed }: Place): number => {
    const own = [name, id].map((one) => one.toLowerCase());
    if (own.some((one) => one.startsWith(wanted))) return 0;
    if (own.some((one) => one.includes(wanted))) return 1;
    return typed.toLowerCase().includes(wanted) ? 2 : 3;
  };
  return places
    .map((place, order) => ({ place, order, score: rank(place) }))
    .filter(({ score }) => score < 3)
    .toSorted((a, b) => a.score - b.score || a.order - b.order)
    .slice(0, limit)
    .map(({ place }) => place);
}

/** The place a maker wrote, if there is one: `Enemies/Slime`, `/enemies/slime/`. */
export function placeWritten(places: readonly Place[], text: string): Place | undefined {
  const wanted = text.trim().toLowerCase().replace(/^\/+|\/+$/g, "");
  return places.find(({ typed }) => typed.toLowerCase() === wanted);
}

/** One crumb per level of where the maker is: the part, then the thing open in it. */
export function crumbsOf(source: Source, place: OpenPlace): Crumb[] {
  const outside = INSIDE[place.view];
  const before = outside ? crumbsOf(source, outside) : [];
  const part: Crumb = { label: WORDS.views[place.view], address: addressOf(place.view) };
  if (place.item === undefined) return [...before, part];
  return [...before, part, { label: itemName(source, place.view, place.item), address: addressOf(place.view, place.item) }];
}

/** The last places the maker was in, newest first, once each. */
export const withRecent = (recent: readonly string[], address: string, max = 8): string[] => [address, ...recent.filter((one) => one !== address)].slice(0, max);

const RECENT_KEY = "terminal-void-studio:recent";

/** What the browser kept; nothing where it keeps nothing. */
export function loadRecent(): string[] {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(stored) ? stored.filter((one): one is string => typeof one === "string") : [];
  } catch {
    return [];
  }
}

export function saveRecent(recent: readonly string[]): void {
  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
  } catch {
    // Kept only until the page closes: the list is a convenience.
  }
}
