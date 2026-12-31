import { LAYOUT_CORNERS, OPTION_GROUPS, type LayoutCorner, type OptionGroup } from "@terminal-void/look";
import type { MouseEvent } from "react";
import { besideInRow } from "@/shared/lib/icons";
import type { Option } from "@/shared/views";
import { GROUP_ORDER, PAD } from "./constants";
import type { CornerProps, PlacedOptions } from "./types";

export const groupOf = ({ icon }: Pick<Option, "icon">): OptionGroup | undefined => (icon ? OPTION_GROUPS[icon] : undefined);

/** Which options stand in a corner: the ones of a group, where its group goes. Without corners (in a fight), none. */
export function placeOptions(options: readonly Pick<Option, "icon">[], groups: Readonly<Record<OptionGroup, LayoutCorner>> | undefined): PlacedOptions {
  const cornered = new Set<number>();
  const corners: Record<LayoutCorner, number[]> = { topLeft: [], topRight: [], bottomLeft: [], bottomRight: [] };
  if (!groups) return { cornered, corners };
  const padPlace = (i: number) => PAD.findIndex(({ icon }) => icon === options[i]?.icon);
  for (const group of GROUP_ORDER) {
    const indices = options.flatMap((option, i) => (groupOf(option) === group ? [i] : []));
    if (group === "move") indices.sort((a, b) => padPlace(a) - padPlace(b));
    corners[groups[group]].push(...indices);
    indices.forEach((i) => cornered.add(i));
  }
  return { cornered, corners };
}

/** The option highlighted at first: the screen's, unless it is in a corner and the list has others. */
export function firstListed(count: number, { cornered }: PlacedOptions, startAt = 0): number {
  if (!cornered.has(startAt)) return startAt;
  const listed = Array.from({ length: count }, (_, i) => i).find((i) => !cornered.has(i));
  return listed ?? startAt;
}

/** Where ← (-1) or → (+1) goes: round the pad or the row of the highlighted corner button, or else along the list's row of icons. */
export function besidePlaced(options: readonly Option[], { cornered, corners }: PlacedOptions, index: number, delta: -1 | 1): number | undefined {
  if (cornered.has(index)) {
    const isMove = (i: number) => groupOf(options[i] ?? {}) === "move";
    const corner = LAYOUT_CORNERS.map((name) => corners[name]).find((indices) => indices.includes(index)) ?? [];
    const row = corner.filter((i) => isMove(i) === isMove(index));
    return row.length < 2 ? undefined : row[(row.indexOf(index) + delta + row.length) % row.length];
  }
  const listed = options.flatMap((_, i) => (cornered.has(i) ? [] : [i]));
  const next = besideInRow(listed.flatMap((i) => options[i] ?? []), listed.indexOf(index), delta);
  return next === undefined ? undefined : listed[next];
}

/** What every button of a corner does, like the ones of the list. */
export const buttonEvents = ({ selected, onChoose, onHover }: Pick<CornerProps, "selected" | "onChoose" | "onHover">, option: Option, i: number) => ({
  type: "button" as const,
  tabIndex: -1,
  "aria-current": i === selected || undefined,
  onClick: () => onChoose(option),
  onMouseMove: (event: MouseEvent) => {
    if (i !== selected && (event.movementX || event.movementY)) onHover(i);
  },
});
