import type { BattleMove } from "@terminal-void/look";
import type { Rule } from "../report";
import { battleOrder } from "./battle";
import { colors } from "./colors";
import { pictures } from "./pictures";
import { texts } from "./texts";
import type { Field, Subject } from "./types";

export const LOOK_RULES: readonly Rule<Subject>[] = [
  { topic: "texts", find: texts },
  { topic: "colors", find: colors },
  { topic: "pictures and elements", find: pictures },
  { topic: "battle order", find: battleOrder },
];

/** By table of the game's data: what each of its ids needs in `content`. */
export const CONTENT: Readonly<Record<string, Field | Record<string, Field>>> = {
  enemies: "text",
  weapons: "text",
  classes: "text",
  races: "text",
  titles: "text",
  areas: "text",
  scenarios: "text",
  spells: { name: "text", description: "line" },
  skills: { name: "text", description: "text" },
  items: { name: "text", description: "text" },
  rooms: { name: "text", description: "text" },
  features: { name: "text", here: "text", option: "text", detail: "line", success: "text", fail: "line" },
};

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
