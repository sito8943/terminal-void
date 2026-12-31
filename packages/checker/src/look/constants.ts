import type { BattleMove, CampOption, HideableOption, OptionIcon, OptionShow } from "@terminal-void/look";
import type { Rule } from "../report";
import { battleOrder } from "./battle";
import { blackScreens, campOnly, hiddenOptions, shadeMenuOnly, switches } from "./camp";
import { colors } from "./colors";
import { layout } from "./layout";
import { options } from "./options";
import { pictures } from "./pictures";
import { songs } from "./songs";
import { texts } from "./texts";
import type { Field, Subject } from "./types";

export const LOOK_RULES: readonly Rule<Subject>[] = [
  { topic: "texts", find: texts },
  { topic: "colors", find: colors },
  { topic: "pictures and elements", find: pictures },
  { topic: "battle order", find: battleOrder },
  { topic: "options", find: options },
  { topic: "layout", find: layout },
  { topic: "camp", find: campOnly },
  { topic: "hidden options", find: hiddenOptions },
  { topic: "black screens", find: blackScreens },
  { topic: "shade only behind the menu", find: shadeMenuOnly },
  { topic: "songs", find: songs },
  { topic: "switches", find: switches },
];

/** By table of the game's data: what each of its ids needs in `content`. */
export const CONTENT: Readonly<Record<string, Field | Record<string, Field>>> = {
  enemies: "named",
  damageTypes: "named",
  enemyTypes: "named",
  conditions: { name: "text", description: "text" },
  stats: { name: "text", short: "text" },
  classes: "text",
  races: "text",
  genders: "text",
  titles: "text",
  areas: "text",
  scenarios: "text",
  spells: { name: "text", description: "line" },
  skills: { name: "text", description: "text" },
  items: { name: "text", description: "text" },
  rooms: { name: "text", description: "text" },
  features: { name: "text", here: "text", option: "text", detail: "line", success: "text", fail: "line" },
};

/** Weapons need no description: the app shows their numbers. */
export const WEAPON_WORDS: Record<string, Field> = { name: "text" };

/** The names a language can say another way for each gender. */
export const BY_GENDER = ["classes", "races", "titles"];

/** The words each kind of room reward needs. */
export const REWARD_WORDS: Readonly<Record<string, Record<string, Field>>> = {
  loot: { gold: "line", item: "line" },
  mana: { gained: "line", full: "text" },
  xp: { gained: "line" },
};

export const COLOR_TOKENS = ["bg", "fg", "dim", "accent", "good", "bad", "warn", "story", "dice"];
export const HEX_COLOR = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
export const LOOK_ID = /^[a-z0-9-]+$/;
/** WCAG AA for normal text. */
export const MIN_CONTRAST = 4.5;

/** Every move of the battle menu (the type makes TS fail if one is missing). */
export const BATTLE_MOVES: readonly string[] = Object.keys({
  attack: true,
  skills: true,
  spells: true,
  potions: true,
  flee: true,
  reactions: true,
  endTurn: true,
} satisfies Record<BattleMove, true>);

/** Every option with an icon, and whether its text changes from one time to another. */
export const OPTION_ICONS: Readonly<Record<string, boolean>> = {
  walk: true,
  leave: true,
  boss: true,
  search: true,
  camp: false,
  rest: false,
  map: false,
  character: false,
  inventory: false,
  shop: false,
  quests: false,
  accept: false,
  decline: false,
  spar: false,
  log: false,
  help: false,
  save: false,
  mainMenu: false,
  back: false,
  continue: false,
  newGame: false,
  heroes: false,
  delete: false,
  settings: false,
  credits: false,
  attack: true,
  skills: false,
  spells: false,
  potion: true,
  flee: false,
  sneak: false,
  endTurn: false,
  goForward: true,
  goBack: true,
  goLeft: true,
  goRight: true,
  goUp: true,
  goDown: true,
} satisfies Record<OptionIcon, boolean>;

export const OPTION_SHOWS: readonly string[] = Object.keys({ text: true, both: true, icon: true } satisfies Record<OptionShow, true>);

/** The options a game can keep for the camp. */
export const CAMP_OPTIONS: readonly string[] = Object.keys({ character: true, inventory: true, log: true, save: true } satisfies Record<CampOption, true>);

/** The options a game can take out of its menus. */
export const HIDEABLE_OPTIONS: readonly string[] = Object.keys({ log: true } satisfies Record<HideableOption, true>);

/** A color of a box of the layout: #rrggbb, or #rrggbbaa with its opacity. */
export const BOX_COLOR = /^#([0-9a-f]{6}|[0-9a-f]{8})$/i;
/** How round a box of the layout can be, in CSS pixels. */
export const RADIUS_PIXELS = { min: 0, max: 64 } as const;

/** The sizes an icon can have in the menus, in CSS pixels. */
export const ICON_PIXELS = { min: 12, max: 64 } as const;

export const ICON_SIZE = 16;
export const ICON_ROW = /^[#.]{16}$/;
