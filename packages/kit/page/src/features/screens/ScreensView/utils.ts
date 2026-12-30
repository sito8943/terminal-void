import { sides } from "@/features/map";
import { FLOWS, SCREENS } from "@/features/screens/constants";
import type { Screen } from "@/features/screens/types";
import { isOn, screensFor } from "@/features/screens/utils";
import { optionName, WORDS } from "@/lang";
import { isMissing, isPoint, matches, partsOf, STUDIO_FILE, toField, type Edit, type Menus, type Places, type Point, type Project, type TextRow } from "@/shared/lib";
import { SIZES } from "./constants";
import type { CardLook, CardOption, Found, ScreenCard, ScreenWay } from "./types";

export const nameOf = (id: string): string => WORDS.screens.names[id] ?? id;

/** The texts of a screen, as the files have them. */
export const rowsOn = (screen: Screen, texts: readonly TextRow[]): TextRow[] => texts.filter(({ path }) => isOn(screen, path));

/** The screens whose name has what is searched, then the texts that have it, screen by screen. */
export function foundIn(texts: readonly TextRow[], search: string): Found[] {
  const wanted = search.trim().toLowerCase();
  if (wanted === "") return [];
  const byName = SCREENS.filter(({ id }) => nameOf(id).toLowerCase().includes(wanted)).map(({ id }): Found => ({ screen: id, row: undefined }));
  const byText = SCREENS.flatMap((screen) => rowsOn(screen, texts).filter((row) => matches(row, search)).map((row): Found => ({ screen: screen.id, row })));
  return [...byName, ...byText];
}

/** Where a screen is, in columns and rows: where the maker put it, or where the studio puts it. */
export function atOf(screen: Screen, saved: Places | null): Point {
  const at: unknown = saved?.[screen.id];
  return isPoint(at) ? at : screen.at;
}

const placeOf = ([column, row]: Point, look: CardLook): [number, number] => [column * SIZES[look].column, row * SIZES[look].row];

/** Going back: to a column on the left, or up in the same one. */
const isBack = ([fromColumn, fromRow]: Point, [toColumn, toRow]: Point) => toColumn < fromColumn || (toColumn === fromColumn && toRow < fromRow);

/** Pixels to columns or rows, to two decimals. */
const cellOf = (value: number, size: number) => Math.round((value / size) * 100) / 100;

/** Screens moved on the canvas, kept in columns and rows, so they stay put in both looks. */
export function moveScreens(saved: Places | null, look: CardLook, moved: readonly { id: string; position: { x: number; y: number } }[]): Edit {
  const { column, row } = SIZES[look];
  const kept = Object.fromEntries(Object.entries(saved ?? {}).filter(([id, at]) => SCREENS.some((screen) => screen.id === id) && isPoint(at)));
  const value = { ...kept, ...Object.fromEntries(moved.map(({ id, position: { x, y } }) => [id, [cellOf(x, column), cellOf(y, row)]])) };
  return { file: STUDIO_FILE, path: ["screens"], value, was: saved };
}

/** Every screen back where the studio puts it. */
export const resetScreens = (saved: Places | null): Edit => ({ file: STUDIO_FILE, path: ["screens"], value: null, was: saved });

function optionsOf(screen: Screen, menus: Menus | null): CardOption[] {
  const usual = typeof menus?.options?.default === "string" ? menus.options.default : "text";
  return screen.options.map((id) => {
    const parts = partsOf(menus?.options?.[id]);
    return { id, name: optionName(id), show: parts.show ?? usual, isWide: parts.wide === true, icon: parts.icon ?? menus?.icons[id] ?? [] };
  });
}

/** By language, how many of these texts nobody wrote yet; languages with none are left out. */
export const missingOf = (project: Project, rows: readonly TextRow[]): Record<string, number> =>
  Object.fromEntries(project.editing.langs.map((lang) => [lang, rows.filter((row) => isMissing(project, lang, row)).length] as const).filter(([, count]) => count > 0));

export function cardsOf(project: Project, look: CardLook, selected: string | undefined, found: readonly Found[]): ScreenCard[] {
  const { texts, lang, menus, screenPlaces } = project.editing;
  const screens = screensFor(menus?.nameLast);
  const open = screens.find(({ id }) => id === selected);
  return screens.map((screen) => {
    const own = rowsOn(screen, texts);
    const lines = own.filter(({ path }) => path[0] !== "content").flatMap(({ values }) => {
      const said = (lang === null ? undefined : values[lang]) ?? Object.values(values).find((value) => value != null);
      return toField(said).split("\n").filter((line) => line.trim() !== "");
    });
    const first = screens.find(({ flow }) => flow === screen.flow) === screen;
    const [x, y] = placeOf(atOf(screen, screenPlaces), look);
    const data: ScreenCard["data"] = {
      screen,
      name: nameOf(screen.id),
      look,
      lines,
      texts: own.length,
      missing: missingOf(project, own),
      options: optionsOf(screen, menus),
      about: WORDS.screens.about[screen.id],
      flowName: first ? WORDS.screens.flows[screen.flow] : undefined,
      isStart: screen === screens[0],
      isOpen: screen.id === selected,
      isFound: found.some(({ screen: id }) => id === screen.id),
      isNear: open !== undefined && (open.goes.some(({ to }) => to === screen.id) || screen.goes.some(({ to }) => to === open.id)),
    };
    return { id: screen.id, type: "screen", position: { x, y }, ariaLabel: data.name, data, className: `flow-${FLOWS.indexOf(screen.flow)}` };
  });
}

/** One line per pair of screens, with what takes players there. Lines back show only for the open screen. */
export function waysOf(menus: Menus | null, saved: Places | null, look: CardLook, selected: string | undefined): ScreenWay[] {
  const screens = screensFor(menus?.nameLast);
  return screens.flatMap((from) =>
    [...new Set(from.goes.map(({ to }) => to))].flatMap((to): ScreenWay[] => {
      const target = screens.find(({ id }) => id === to);
      const isHot = from.id === selected || to === selected;
      if (!target) return [];
      const [start, end] = [atOf(from, saved), atOf(target, saved)];
      if (isBack(start, end) && !isHot) return [];
      const by = from.goes.filter((way) => way.to === to).map(({ by: option }) => option);
      const icons = by.flatMap((option) => (option === undefined ? [] : [menus?.icons[option] ?? []]));
      const isAuto = icons.length === 0;
      const [sourceHandle, targetHandle] = sides(placeOf(start, look), placeOf(end, look));
      const [dx, dy] = [Math.abs(end[0] - start[0]), Math.abs(end[1] - start[1])];
      const isArc = (dy === 0 && dx > 1) || (dx === 0 && dy > 1);
      const className = ["way", isHot && "way--hot", (isAuto || isBack(start, end)) && "way--soft"].filter(Boolean).join(" ");
      return [{ id: `${from.id} ${to}`, type: "way", source: from.id, target: to, sourceHandle, targetHandle, className, focusable: false, data: { icons, isArc, isHot } }];
    }),
  );
}
