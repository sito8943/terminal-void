import type { GameLook, OptionIcon, OptionShow } from "@terminal-void/look";
import type { Option, ScreenView } from "@/shared/views";
import { LOOK } from "@/shared/lib/game";
import { ICONS } from "./constants";

type Looks = GameLook["options"];
type Shown = Pick<Option, "icon" | "detail" | "show">;

/** How an option shows: as the game says, but never without its text if it has more to say. */
export function showOf({ icon, detail, show: here }: Shown, looks: Looks = LOOK.options): OptionShow {
  if (!icon) return "text";
  if (here) return here;
  const own = looks?.[icon];
  const show = (typeof own === "object" ? own.show : own) ?? looks?.default ?? "text";
  return show === "icon" && detail ? "both" : show;
}

/** The drawing of an icon: the game's, or the engine's. */
export function drawingOf(icon: OptionIcon, looks: Looks = LOOK.options): readonly string[] {
  const own = looks?.[icon];
  return (typeof own === "object" ? own.icon : undefined) ?? ICONS[icon];
}

/** The size the game gives an option's icon, in CSS pixels: its own, or the one for all. Nothing: the app's usual one. */
export function sizeOf(icon: OptionIcon, looks: Looks = LOOK.options): number | undefined {
  const own = looks?.[icon];
  const size: unknown = (typeof own === "object" ? own.size : undefined) ?? looks?.size;
  return typeof size === "number" && size > 0 ? size : undefined;
}

/** The game's own picture of an icon, if it has one: shown instead of any drawing. */
export function pictureOf(icon: OptionIcon, pictures: GameLook["pictures"]["icons"] = LOOK.pictures.icons): string | undefined {
  return pictures?.[icon]?.src;
}

/** Whether the game wants the option's button as wide as the list on a phone. */
export function wantsWide(icon: OptionIcon, looks: Looks = LOOK.options): boolean {
  const own = looks?.[icon];
  return typeof own === "object" && own.wide === true;
}

/** Where ← (-1) or → (+1) goes in the row of options that are only an icon, round its ends. Undefined outside the row: the rest are one above the other. */
export function besideInRow(options: readonly Shown[], index: number, delta: -1 | 1, looks: Looks = LOOK.options): number | undefined {
  const row = options.flatMap((option, i) => (showOf(option, looks) === "icon" ? [i] : []));
  const at = row.indexOf(index);
  return at < 0 || row.length < 2 ? undefined : row[(at + delta + row.length) % row.length];
}

/** The painted squares of a drawing as an SVG path, one piece per run in a row. */
export const pathOf = (drawing: readonly string[]): string =>
  drawing.flatMap((row, y) => [...row.matchAll(/#+/g)].map((run) => `M${run.index} ${y}h${run[0].length}v1h-${run[0].length}z`)).join("");

/** Options that are only an icon go last, so they are together in one row. The highlight starts on the same option. */
export function iconsLast(view: ScreenView, looks: Looks = LOOK.options): ScreenView {
  const small = view.options.filter((o) => showOf(o, looks) === "icon");
  if (small.length === 0) return view;
  const options = [...view.options.filter((o) => !small.includes(o)), ...small];
  const first = view.options[view.startAt ?? 0];
  return { ...view, options, ...(view.startAt !== undefined && first && { startAt: options.indexOf(first) }) };
}
