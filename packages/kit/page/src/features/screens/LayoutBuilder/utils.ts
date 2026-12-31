import { GROUP_CORNERS, LAYOUT_CORNERS, OPTION_GROUPS, type BoxLook, type LayoutBreakpoint, type LayoutCorner, type OptionGroup, type OptionLayout } from "@terminal-void/look";
import { SCREENS } from "@/features/screens/constants";
import { isTable } from "@/shared/lib";
import { NO_COLOR, PREVIEW_SCREEN } from "./constants";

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

/**
 * Where the app puts the options of the game's menu on a width: the ones of a group in its corner, the rest in the list. Camp-only and
 * hidden ones are not on the menu; the exits with a direction are the movement pad.
 */
export function menuPlaces({ icons, hiddenOptions, campOnly }: { icons: Record<string, unknown>; hiddenOptions: readonly string[] | null; campOnly: readonly string[] | null }, breakpoint: LayoutBreakpoint) {
  const offered = (SCREENS.find(({ id }) => id === PREVIEW_SCREEN)?.options ?? []).filter(
    (id) => Object.hasOwn(icons, id) && !hiddenOptions?.includes(id) && !campOnly?.includes(id),
  );
  const inCorner = (corner: LayoutCorner) =>
    GROUP_ORDER.filter((group) => GROUP_CORNERS[breakpoint][group] === corner).flatMap((group) => offered.filter((id) => groupOf(id) === group));
  return {
    listed: offered.filter((id) => groupOf(id) === undefined),
    corners: Object.fromEntries(LAYOUT_CORNERS.map((corner) => [corner, inCorner(corner)])) as Record<LayoutCorner, string[]>,
    pad: GROUP_CORNERS[breakpoint].move,
  };
}
