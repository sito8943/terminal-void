import { sides } from "@/features/map";
import { FLOWS, SCREENS } from "@/features/screens/constants";
import type { Screen } from "@/features/screens/types";
import { isOn } from "@/features/screens/utils";
import { optionName, WORDS } from "@/lang";
import { matches, partsOf, toField, type Menus, type Project, type TextRow } from "@/shared/lib";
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

const placeOf = ({ at: [column, row] }: Screen, look: CardLook): [number, number] => [column * SIZES[look].column, row * SIZES[look].row];

/** Going back: to a column on the left, or up in the same one. */
const isBack = (from: Screen, to: Screen) => to.at[0] < from.at[0] || (to.at[0] === from.at[0] && to.at[1] < from.at[1]);

function optionsOf(screen: Screen, menus: Menus | null): CardOption[] {
  const usual = typeof menus?.options?.default === "string" ? menus.options.default : "text";
  return screen.options.map((id) => {
    const parts = partsOf(menus?.options?.[id]);
    return { id, name: optionName(id), show: parts.show ?? usual, isWide: parts.wide === true, icon: parts.icon ?? menus?.icons[id] ?? [] };
  });
}

export function cardsOf({ editing: { texts, lang, menus } }: Project, look: CardLook, selected: string | undefined, found: readonly Found[]): ScreenCard[] {
  const open = SCREENS.find(({ id }) => id === selected);
  return SCREENS.map((screen) => {
    const own = rowsOn(screen, texts);
    const lines = own.filter(({ path }) => path[0] !== "content").flatMap(({ values }) => {
      const said = (lang === null ? undefined : values[lang]) ?? Object.values(values).find((value) => value != null);
      return toField(said).split("\n").filter((line) => line.trim() !== "");
    });
    const first = SCREENS.find(({ flow }) => flow === screen.flow) === screen;
    const [x, y] = placeOf(screen, look);
    const data: ScreenCard["data"] = {
      screen,
      name: nameOf(screen.id),
      look,
      lines,
      texts: own.length,
      options: optionsOf(screen, menus),
      about: WORDS.screens.about[screen.id],
      flowName: first ? WORDS.screens.flows[screen.flow] : undefined,
      isStart: screen === SCREENS[0],
      isFound: found.some(({ screen: id }) => id === screen.id),
      isNear: open !== undefined && (open.goes.some(({ to }) => to === screen.id) || screen.goes.some(({ to }) => to === open.id)),
    };
    return { id: screen.id, type: "screen", position: { x, y }, selected: screen.id === selected, ariaLabel: data.name, data, className: `flow-${FLOWS.indexOf(screen.flow)}` };
  });
}

/** One line per pair of screens, with what takes players there. Lines back show only for the open screen. */
export function waysOf(menus: Menus | null, look: CardLook, selected: string | undefined): ScreenWay[] {
  return SCREENS.flatMap((from) =>
    [...new Set(from.goes.map(({ to }) => to))].flatMap((to): ScreenWay[] => {
      const target = SCREENS.find(({ id }) => id === to);
      const isHot = from.id === selected || to === selected;
      if (!target || (isBack(from, target) && !isHot)) return [];
      const by = from.goes.filter((way) => way.to === to).map(({ by: option }) => option);
      const icons = by.flatMap((option) => (option === undefined ? [] : [menus?.icons[option] ?? []]));
      const isAuto = icons.length === 0;
      const [sourceHandle, targetHandle] = sides(placeOf(from, look), placeOf(target, look));
      const [dx, dy] = [Math.abs(target.at[0] - from.at[0]), Math.abs(target.at[1] - from.at[1])];
      const isArc = (dy === 0 && dx > 1) || (dx === 0 && dy > 1);
      const className = ["way", isHot && "way--hot", (isAuto || isBack(from, target)) && "way--soft"].filter(Boolean).join(" ");
      return [{ id: `${from.id} ${to}`, type: "way", source: from.id, target: to, sourceHandle, targetHandle, className, focusable: false, data: { icons, isArc, isHot } }];
    }),
  );
}
