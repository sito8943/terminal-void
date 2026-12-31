import { GROUP_CORNERS, LAYOUT_CORNERS, OPTION_GROUPS, type BoxLook, type LayoutBreakpoint, type LayoutCorner, type OptionGroup, type OptionLayout } from "@terminal-void/look";
import type { Screen } from "@/features/screens/types";
import { isTable } from "@/shared/lib";
import { ENCOUNTER_SCREEN, FIGHT_FLOW, MAX_ZOOM, MENU_SCREEN, MIN_ZOOM, NO_COLOR, PLACE_FIRST } from "./constants";
import type { Point, Shop, Size, View } from "./types";

const boxOf = (value: unknown): BoxLook | undefined => {
  if (!isTable(value)) return undefined;
  const { background, radius } = value;
  return { ...(typeof background === "string" && { background }), ...(typeof radius === "number" && { radius }) };
};

/** look.json's `layout` as the page can read it: what is not as it should is left out (the checker says it). */
export function readLayout(value: Record<string, unknown> | null): OptionLayout {
  const corner = boxOf(value?.corner);
  const button = boxOf(value?.button);
  return { ...(corner && { corner }), ...(button && { button }) };
}

/** How an edit changes one part of `layout`; the whole field comes and goes with its first and last part. `null`: nothing changes. */
export function layoutEdit(layout: Record<string, unknown> | null, key: string, value: unknown) {
  const was = layout?.[key] ?? null;
  if (was === null && value === null) return null;
  const { [key]: _, ...others } = layout ?? {};
  if (layout === null) return { path: ["layout"], value: { [key]: value }, was: null };
  if (value === null && Object.keys(others).length === 0) return { path: ["layout"], value: null, was: layout };
  return { path: ["layout", key], value, was };
}

/** `#rrggbbaa` or `#rrggbb` as a color and how solid it is, from 0 to 100. */
export function splitColor(color: string | undefined): { hex: string; opacity: number } {
  const found = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(color ?? "");
  if (!found) return { hex: NO_COLOR, opacity: 100 };
  const [, rgb = "", alpha] = found;
  return { hex: `#${rgb.toLowerCase()}`, opacity: alpha === undefined ? 100 : Math.round((parseInt(alpha, 16) / 255) * 100) };
}

/** A color and its opacity (0 to 100) as look.json writes them: `#rrggbb` when it is solid. */
export function joinColor(hex: string, opacity: number): string {
  const share = Math.min(100, Math.max(0, Math.round(opacity)));
  if (share === 100) return hex;
  return `${hex}${Math.round((share / 100) * 255).toString(16).padStart(2, "0")}`;
}

/** A box with one field changed; `null` when nothing is left of it. */
export function changedBox(box: BoxLook | undefined, more: BoxLook | { radius: null }): BoxLook | null {
  const next = Object.fromEntries(Object.entries({ ...box, ...more }).filter(([, value]) => value !== null && value !== undefined));
  return Object.keys(next).length > 0 ? next : null;
}

/** In a corner the hero's options come before the game's own. */
const GROUP_ORDER: readonly OptionGroup[] = ["hero", "system"];

const groupOf = (id: string): OptionGroup | undefined => (OPTION_GROUPS as Readonly<Record<string, OptionGroup | undefined>>)[id];

export const isFight = ({ id, flow }: Pick<Screen, "id" | "flow">): boolean => flow === FIGHT_FLOW || id === ENCOUNTER_SCREEN;

/**
 * Where the app puts the options of a screen on a width: the ones of a group in its corner (none in a fight), the rest in the list.
 * Hidden ones are nowhere, and camp-only ones are not on the game menu, where the exits with a direction are the movement pad.
 */
export function screenPlaces(
  screen: Pick<Screen, "id" | "flow" | "options">,
  { icons, hiddenOptions, campOnly }: { icons: Record<string, unknown>; hiddenOptions: readonly string[] | null; campOnly: readonly string[] | null },
  breakpoint: LayoutBreakpoint,
) {
  const isMenu = screen.id === MENU_SCREEN;
  const offered = screen.options.filter((id) => Object.hasOwn(icons, id) && !hiddenOptions?.includes(id) && !(isMenu && campOnly?.includes(id)));
  const groupAt = isFight(screen) ? () => undefined : groupOf;
  const inCorner = (corner: LayoutCorner) =>
    GROUP_ORDER.filter((group) => GROUP_CORNERS[breakpoint][group] === corner).flatMap((group) => offered.filter((id) => groupAt(id) === group));
  return {
    listed: offered.filter((id) => groupAt(id) === undefined),
    corners: Object.fromEntries(LAYOUT_CORNERS.map((corner) => [corner, inCorner(corner)])) as Record<LayoutCorner, string[]>,
    pad: isMenu ? GROUP_CORNERS[breakpoint].move : undefined,
  };
}

/** Pictures by kind and id, as the page gets them. */
type Pictures = Readonly<Record<string, Readonly<Record<string, string>>>>;

interface Behind {
  screen: Pick<Screen, "id" | "flow">;
  /** The screen of the app shown; none for those with no picture of their own. */
  step: string | undefined;
  /** The group whose picture the step takes when it has none. */
  group: string | undefined;
  place: { scenario: string; area: string };
  pictures: Pictures;
  black: readonly string[] | null;
}

/** The picture behind a screen, chosen as the game chooses it. */
export function pictureBehind({ screen, step, group, place, pictures, black }: Behind): string | undefined {
  const fromPlace = pictures.scenarios?.[place.scenario] ?? pictures.areas?.[place.area];
  if (isFight(screen)) return fromPlace;
  if (step === undefined) return fromPlace;
  if (black?.includes(step)) return undefined;
  const own = pictures.screens?.[step] ?? (group === undefined ? undefined : pictures.screens?.[group]);
  return step === PLACE_FIRST ? (fromPlace ?? own) : (own ?? fromPlace);
}

/** The picture changed from the preview: the shared one while every step shows it, else the own one of the step shown. */
export function pictureTarget({ shared, steps, step, pictures, isSplit }: { shared: string | undefined; steps: readonly string[]; step: string | undefined; pictures: Readonly<Record<string, string>>; isSplit: boolean }) {
  const stepsWithOwn = steps.filter((id) => pictures[id] !== undefined);
  const isOne = shared === undefined ? undefined : !isSplit && stepsWithOwn.length === 0;
  return { target: isOne ? shared : step, isOne, stepsWithOwn };
}

/** A value no further from 0 than the room to spare: 0 when there is none. */
const within = (value: number, spare: number): number => (spare > 0 ? Math.min(spare, Math.max(-spare, value)) : 0);

/** A view that keeps the preview in its place: centered on the sides it fits, and never leaving a gap on the ones it doesn't. */
export function clampView({ zoom, x, y }: View, base: Size, place: Size): View {
  return { zoom, x: within(x, (base.width * zoom - place.width) / 2), y: within(y, (base.height * zoom - place.height) / 2) };
}

/** Zooms keeping what is under the point where it is. */
export function zoomAt(view: View, zoom: number, point: Point, base: Size, place: Size): View {
  const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
  const share = next / view.zoom;
  return clampView({ zoom: next, x: point.x - (point.x - view.x) * share, y: point.y - (point.y - view.y) * share }, base, place);
}

const tableIn = (value: unknown): Readonly<Record<string, unknown>> => (isTable(value) ? value : {});

/** The engine's `shopHere`, for the whole game: with shop NPCs (the one in the room shown first), else if it sells or buys something. */
export function shopOf(data: Readonly<Record<string, unknown>>, room: string): Shop {
  const keepers = Object.entries(tableIn(data.npcs)).filter(([, npc]) => tableIn(npc).shop !== undefined);
  const keeper = keepers.find(([, npc]) => tableIn(npc).room === room) ?? keepers[0];
  if (keeper) return { at: "npc", npc: keeper[0] };
  const { shopItems, sellValues } = tableIn(data.game);
  return Object.keys(tableIn(shopItems)).length > 0 || Object.keys(tableIn(sellValues)).length > 0 ? { at: "everywhere" } : { at: "none" };
}
