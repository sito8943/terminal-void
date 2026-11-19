import type { ClassKey, EnemyKey, ItemKey, MessageKey, MessageParams, WeaponKey } from "@terminal-void/engine";

export type LangCode = "en" | "es";

/** Message params after names are resolved to text. */
type Resolved<P> = { [K in keyof P]: P[K] extends number ? number : string };

/** One translation per engine message key — TS fails if a locale misses one. */
export type MessageTexts = { [K in MessageKey]: (p: Resolved<MessageParams[K]>) => string };

export interface ContentTexts {
  enemies: Record<EnemyKey, string>;
  weapons: Record<WeaponKey, string>;
  items: Record<ItemKey, { name: string; description: string }>;
  classes: Record<ClassKey, string>;
}

/** UI-only feedback lines kept in the history (re-translated if the language changes). */
export interface FeedbackParams {
  loaded: { name: string };
  saved: Record<string, never>;
  saveFailed: Record<string, never>;
  invalidChoice: Record<string, never>;
}

export type FeedbackKey = keyof FeedbackParams;

export type FeedbackTexts = { [K in FeedbackKey]: (p: FeedbackParams[K]) => string };

export interface UiTexts {
  titles: Record<
    "title" | "confirmNew" | "name" | "class" | "character" | "inventory" | "shop" | "log" | "menu" | "battle" | "camp",
    string
  >;
  options: Record<
    | "continueGame" | "startGame" | "newGame" | "confirmYes" | "confirmNo" | "back" | "explore"
    | "makeCamp" | "breakCamp" | "rest" | "character" | "inventory" | "shop" | "log" | "save" | "mainMenu" | "attack" | "usePotion" | "flee",
    string
  >;
  lines: {
    willBeLost: (name: string, level: number) => string;
    areYouSure: string;
    nameStory: string[];
    classStory: string[];
    bagEmpty: string;
    logEmpty: string;
  };
  sheet: {
    character: (name: string, level: number) => string;
    class: (name: string) => string;
    hp: (hp: number, max: number) => string;
    atk: (atk: number) => string;
    def: (def: number) => string;
    xp: (xp: number, next: number) => string;
    gold: (gold: number) => string;
    defeated: (names: string) => string;
    weapon: (name: string, dice: string) => string;
    hpGold: (hp: number, max: number, gold: number) => string;
    goldWeapon: (gold: number, weapon: string, dice: string) => string;
    fighterHp: (name: string, hp: number, max: number) => string;
    actsFirst: (name: string) => string;
    campTurns: (turns: number) => string;
    ambushRisk: (percent: number) => string;
    classOption: (name: string, hp: number, atk: number, def: number, weapon: string) => string;
    shopOption: (name: string, detail: string, price: number) => string;
    damage: (dice: string) => string;
  };
  prompt: Record<"name" | "command" | "nameLabel" | "commandLabel", string>;
}

export interface Locale {
  ui: UiTexts;
  feedback: FeedbackTexts;
  messages: MessageTexts;
  content: ContentTexts;
}
