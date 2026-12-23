import type { MessageKey, MessageParams } from "@terminal-void/engine";
import type { FEATURES, AreaKey, ClassKey, EnemyKey, FeatureKey, ItemKey, RoomKey, ScenarioKey, SkillKey, SpellKey, TitleKey, WeaponKey } from "@terminal-void/game";
import type { BattleLog, DiceCategory, DiceVisibility, TextSpeed } from "../lib/settings";

export type LangCode = "en" | "es";

/** Message params after names are resolved to text. */
type Resolved<P> = { [K in keyof P]: P[K] extends number ? number : string };

/**
 * One translation per engine message key — TS fails if a locale misses one. `show` says which dice
 * details the player wants to see; a message that is only a roll returns "" when hidden.
 */
export type MessageTexts = {
  [K in MessageKey]: K extends `feature.${string}`
    ? // These also get the params as the engine sent them: the words depend on which feature it is.
      (p: Resolved<MessageParams[K]>, show: DiceVisibility, raw: MessageParams[K]) => string
    : (p: Resolved<MessageParams[K]>, show: DiceVisibility) => string;
};

/** The words of something to try in a room. */
export interface BaseFeatureTexts {
  name: string;
  /** Line of the room that has it. */
  here: string;
  /** Option that tries it, and what it means: the chance, what a failure can cost and whether the hero uses magic. */
  option: string;
  detail: (p: { percent: number; hp: number; mana: boolean }) => string;
  success: string;
  fail: (damage: number) => string;
}

/** The words each kind of reward needs. */
export interface FeatureRewardTexts {
  loot: { gold: (gold: number, total: number) => string; item: (item: string) => string };
  mana: { gained: (mp: number) => string; full: string };
  xp: { gained: (xp: number) => string };
}

/** Exactly the words this feature's rewards need. */
export type FeatureTexts<K extends FeatureKey> = BaseFeatureTexts & Pick<FeatureRewardTexts, (typeof FEATURES)[K]["rewards"][number]["do"]>;

export type AnyFeatureTexts = BaseFeatureTexts & Partial<FeatureRewardTexts>;

/**
 * Dice detail fragments per locale. Each returns "" when a value is missing (old log entries).
 */
export interface DiceTexts {
  explore: (p: { roll: number; surpriseMax: number; battleMax: number; nothingMax: number }) => string;
  initiative: (p: { name: string; roll: number; other: number; advantage: number; bonus: number }) => string;
  attack: (p: { roll: number; other: number; advantage: number; bonus: number; ac: number }) => string;
  save: (p: { roll: number; bonus: number; dc: number }) => string;
  watch: (p: { roll: number; ambushMax: number; perfect: number }) => string;
  flee: (p: { roll: number; target: number }) => string;
  check: (p: { roll: number; bonus: number; target: number }) => string;
}

export interface ContentTexts {
  enemies: Record<EnemyKey, string>;
  weapons: Record<WeaponKey, string>;
  spells: Record<SpellKey, { name: string; description: (dice: string) => string }>;
  skills: Record<SkillKey, { name: string; description: string }>;
  items: Record<ItemKey, { name: string; description: string }>;
  classes: Record<ClassKey, string>;
  titles: Record<TitleKey, string>;
  areas: Record<AreaKey, string>;
  scenarios: Record<ScenarioKey, string>;
  rooms: Record<RoomKey, { name: string; description: string }>;
  features: { [K in FeatureKey]: FeatureTexts<K> };
}

/** UI-only feedback lines kept in the history (re-translated if the language changes). */
export interface FeedbackParams {
  updated: Record<string, never>;
  loaded: { name: string };
  corruptSave: { backedUp: boolean };
  saved: Record<string, never>;
  saveFailed: Record<string, never>;
  invalidChoice: Record<string, never>;
}

export type FeedbackKey = keyof FeedbackParams;

export type FeedbackTexts = { [K in FeedbackKey]: (p: FeedbackParams[K]) => string };

export interface UiTexts {
  titles: Record<
    "title" | "confirmNew" | "name" | "class" | "character" | "inventory" | "shop" | "log" | "menu" | "battle" | "encounter" | "camp" | "credits" | "skills" | "spells" | "settings" | "diceDetails",
    string
  >;
  options: Record<
    | "continueGame" | "startGame" | "newGame" | "confirmYes" | "confirmNo" | "back"
    | "makeCamp" | "breakCamp" | "rest" | "character" | "inventory" | "shop" | "log" | "save" | "mainMenu" | "credits" | "attack" | "skills" | "spells" | "flee" | "endTurn" | "reactionsOff" | "reactionsOn" | "equipYes" | "equipNo" | "fight" | "sneak" | "settings",
    string
  >;
  /** Settings screen: every option says its value, so labels must fit in a narrow phone (settingsView.test.ts checks it). */
  settings: {
    language: (name: string) => string;
    /** Offers this language to whoever has another one. */
    switchHere: string;
    textSpeed: (speed: TextSpeed) => string;
    /** The speeds on their own, as options. */
    speeds: Record<TextSpeed, string>;
    /** Asked the first time the game is opened. */
    firstSpeed: { title: string; sample: (speed: string) => string; hint: string; go: string };
    battleLog: (fights: BattleLog) => string;
    battleLogDetail: string;
    dice: (shown: number, total: number) => string;
    sound: (on: boolean) => string;
    sfxVolume: (percent: number) => string;
    uiVolume: (percent: number) => string;
    effects: (on: boolean) => string;
    lessMotion: string;
    showAll: string;
    hideAll: string;
    kinds: Record<DiceCategory, string>;
    diceKind: (kind: string, shown: boolean) => string;
  };
  /** Dialog for a new version of the web app. `hero`: whose game is saved first, or null. */
  update: {
    title: string;
    story: string[];
    now: string;
    nowDetail: (hero: string | null) => string;
    later: string;
    laterDetail: string;
    /** Reboot sequence, typed line by line. */
    steps: (hero: string | null) => string[];
    failed: string;
  };
  /** Only in the terminal version: the web has nothing to exit from. */
  terminal: { exit: string; goodbye: string };
  lines: {
    willBeLost: (name: string, level: number) => string;
    areYouSure: string;
    nameStory: string[];
    classStory: string[];
    bagEmpty: string;
    /** "Equip Axe (1d10+2)". */
    equip: (weapon: string) => string;
    equipNow: string;
    logEmpty: string;
    /** Exit option: walk to a neighbouring room. */
    walkTo: (room: string) => string;
    attackTarget: (enemy: string) => string;
    /** A skill or spell aimed at an enemy: "Firebolt Goblin 2". */
    useOn: (name: string, enemy: string) => string;
    /** Questions of the battle menus. */
    attackWho: string;
    useOnWho: (name: string) => string;
    /** A spell with several hits: which one is being aimed, and at whom the ones before went ("" for the first). */
    splitWho: (name: string, n: number, hits: number, aimed: string) => string;
    /** All the hits left at the last enemy picked. */
    restAt: (enemy: string) => string;
    pickSkill: string;
    pickSpell: string;
    /** Encounter: what to do, and what each choice means. */
    fightOrSneak: string;
    fightDetail: string;
    sneakDetail: (percent: number) => string;
    /** The room before an undefeated boss. */
    bossNear: string;
    /** "Second Wind (1 left)". */
    usesLeft: (skill: string, left: number) => string;
    usePotion: (potion: string) => string;
    reactionsDetail: string;
    /** Recommended levels of the area behind an exit. */
    areaLevels: (area: string, from: number, to: number) => string;
    /** Joins several names: "Goblin 1, Wolf and Orc". */
    list: (names: string[]) => string;
  };
  sheet: {
    /** Where the hero is: "Boot Sector · Cold Start". */
    location: (area: string, scenario: string) => string;
    character: (name: string, level: number) => string;
    class: (name: string) => string;
    titles: (list: string) => string;
    hp: (hp: number, max: number) => string;
    mp: (mp: number, max: number) => string;
    spellCost: (name: string, cost: number) => string;
    /** Names only; the details have their own screen. */
    spells: (list: string) => string;
    skills: (list: string) => string;
    /** "Action Surge (1 per battle): …"; no uses for the ones without a limit. */
    skill: (name: string, uses: number | null, description: string) => string;
    hidden: string;
    marked: string;
    asleep: string;
    aiming: string;
    noReactions: string;
    /** A spell the hero will learn: "Level 3: Sleep". */
    learnedAt: (level: number, name: string) => string;
    /** Amount of MP: "40 MP". */
    manaAmount: (mp: number) => string;
    attackBonus: (bonus: number, attacks: number) => string;
    ac: (ac: number) => string;
    xp: (xp: number, next: number) => string;
    gold: (gold: number) => string;
    defeated: (names: string) => string;
    weapon: (name: string, dice: string) => string;
    hpGold: (hp: number, max: number, gold: number) => string;
    goldWeapon: (gold: number, weapon: string, dice: string) => string;
    fighterHp: (name: string, hp: number, max: number) => string;
    /** Under an enemy's picture. */
    foeHp: (hp: number, max: number) => string;
    /** Everyone's turns, in order. */
    turnOrder: (names: string[]) => string;
    /** What the hero can still use this turn. */
    turnLeft: (left: { action: boolean; attacks: number; bonus: boolean }) => string;
    campTurns: (turns: number) => string;
    ambushRisk: (percent: number) => string;
    classOption: (name: string, hp: number, ac: number, weapon: string) => string;
    /** Under a shop item: how many of it are in the bag. */
    owned: (count: number) => string;
    shopOption: (name: string, detail: string, price: number) => string;
    sellOption: (weapon: string, price: number) => string;
    equipped: (weapon: string) => string;
    inBag: (weapon: string) => string;
    /** Average weapon damage: this one's and the equipped one's. */
    compareDamage: (average: number, current: number) => string;
    damage: (dice: string) => string;
    /** Weapon bonuses: to attack and damage, lowest d20 that crits, spells. */
    critFrom: (roll: number) => string;
    magicBonus: (bonus: number) => string;
    extraSpell: (power: number) => string;
  };
  prompt: Record<"name" | "command" | "nameLabel" | "commandLabel" | "send", string>;
}

export interface Locale {
  ui: UiTexts;
  feedback: FeedbackTexts;
  messages: MessageTexts;
  content: ContentTexts;
}
