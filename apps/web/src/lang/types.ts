import type { Condition, MessageKey, MessageParams } from "@terminal-void/engine";
import type { AnyFeatureTexts, AttackTexts, ConditionTexts, ContentTexts, SkillTexts, GameWords, LangCode, Resolved, StoryKey } from "@terminal-void/look";
import type { BattleLog, DiceCategory, DiceVisibility, TextSpeed } from "@/shared/lib/settings";
import type { TipId } from "@/shared/lib/tips";

export type { AnyFeatureTexts, ContentTexts, LangCode };

export type TipTexts = Record<TipId, string>;

export type HelpTopic = "dice" | "attack" | "hp" | "turn" | "advantage" | "magic" | "camp" | "levels";

/** A d20 that may have advantage: the dice that didn't count (`others` if several), or the number it added (`flat`), already in `bonus`. */
export interface AdvantageRoll {
  roll: number;
  other: number;
  others?: string | undefined;
  flat?: number | undefined;
  advantage: number;
  bonus: number;
}

/** What the help says in numbers, from the game's rules. Percentages are whole. */
export interface HelpNumbers {
  fumble: number;
  crit: number;
  flee: number;
  goldLost: number;
  firstRisk: number;
  maxRisk: number;
  perfect: number;
  maxLevel: number;
  /** How many d20 advantage rolls; 1 where it adds `advantageBonus` instead. */
  advantageDice: number;
  advantageBonus: number;
  /** Some spell never misses. */
  sureSpells: boolean;
  /** Some spell works by itself on the enemies' turn: a shield, or one that answers a hit. */
  reactionSpells: boolean;
}

/** "How to play". */
export interface HelpTexts {
  intro: string;
  topics: Record<HelpTopic, { title: string; lines: (n: HelpNumbers) => string[] }>;
}

/** What some lines need from the language's own content, besides the names in their params. */
export interface MessageExtra {
  /** The room feature the message is about. */
  feature?: AnyFeatureTexts;
  /** The NPC the message is about: its words. */
  npc?: { lines?: readonly string[]; after?: readonly string[] };
  /** The quest the message is about: its words, with `talk` the line of the message's NPC. */
  quest?: {
    offer?: readonly string[];
    reminder?: string | undefined;
    talk?: string | undefined;
    /** The label of the objective the message is about. */
    objective?: string | undefined;
    /** The labels of the objectives left that can be done now. */
    next?: readonly string[];
    done?: string | undefined;
    /** Who the quest is handed in to, when it is. */
    giver?: string | undefined;
  };
  /** The skill or spell the message is about. */
  skill?: Pick<SkillTexts, "used">;
  /** The condition the message is about: its name (the game's, the app's for prone and paralyzed, or its id) and the game's own lines. */
  condition?: Omit<ConditionTexts, "description">;
  /** The enemy's attack the message is about, and the line the game says its hits with. */
  attack?: { used?: AttackTexts["used"] };
}

/**
 * One line per engine message key — TS fails if a locale misses one. `show` says which dice details the player wants to see;
 * a message that is only a roll returns "" when hidden.
 */
export type MessageTexts = {
  [K in MessageKey]: K extends "battle.hit" | "battle.crit" | `feature.${string}` | "npc.talk" | "npc.after" | "quest.offer" | "quest.reminder" | "quest.talk" | "quest.objective" | "quest.next" | "quest.done" | "boss.raises" | `battle.condition.${string}` | "battle.spell.condition" | "battle.spell.resist" | "error.cantAttack" | "error.cantFlee" | "error.alreadyHas"
    ? (p: Resolved<MessageParams[K]>, show: DiceVisibility, extra: MessageExtra) => string
    : (p: Resolved<MessageParams[K]>, show: DiceVisibility) => string;
};

/**
 * Dice detail fragments per locale. Each returns "" when a value is missing (old log entries).
 */
export interface DiceTexts {
  explore: (p: { roll: number; surpriseMax: number; battleMax: number; nothingMax: number }) => string;
  initiative: (p: AdvantageRoll & { name: string }) => string;
  attack: (p: AdvantageRoll & { ac: number }) => string;
  save: (p: { roll: number; bonus: number; dc: number } & Partial<Omit<AdvantageRoll, "roll" | "bonus">>) => string;
  watch: (p: { roll: number; ambushMax: number; perfect: number }) => string;
  flee: (p: { roll: number; target: number }) => string;
  check: (p: { roll: number; bonus: number; target: number }) => string;
}

/** UI-only feedback lines kept in the history (re-translated if the language changes). */
export interface FeedbackParams {
  updated: Record<string, never>;
  loaded: { name: string };
  heroDeleted: { name: string };
  heroesFull: { max: number };
  corruptSave: { backedUp: boolean };
  saved: Record<string, never>;
  saveFailed: Record<string, never>;
  invalidChoice: Record<string, never>;
  tip: { id: TipId };
}

export type FeedbackKey = keyof FeedbackParams;

export type FeedbackTexts = { [K in FeedbackKey]: (p: FeedbackParams[K]) => string };

export interface UiTexts {
  titles: Record<
    "title" | "heroes" | "deleteHero" | "name" | "race" | "gender" | "class" | "character" | "map" | "inventory" | "shop" | "log" | "menu" | "battle" | "encounter" | "camp" | "quests" | "credits" | "skills" | "spells" | "settings" | "diceDetails" | "help" | "walk",
    string
  >;
  options: Record<
    | "continueGame" | "startGame" | "newGame" | "newHero" | "heroes" | "deleteHero" | "confirmYes" | "confirmNo" | "back" | "carryOn" | "goForward" | "goBack" | "goLeft" | "goRight" | "goUp" | "goDown"
    | "walk" | "makeCamp" | "breakCamp" | "rest" | "map" | "character" | "inventory" | "quests" | "acceptQuest" | "declineQuest" | "shop" | "log" | "save" | "mainMenu" | "credits" | "attack" | "skills" | "spells" | "flee" | "endTurn" | "reactionsOff" | "reactionsOn" | "equipYes" | "equipNo" | "fight" | "sneak" | "spar" | "settings" | "help",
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
    firstSpeed: { title: string; sample: (speed: string) => string; hint: string };
    /** Asked right after it, in games that want it. */
    firstAutoSave: { title: string; story: string; hint: string; yes: string; no: string };
    battleLog: (fights: BattleLog) => string;
    battleLogDetail: string;
    dice: (shown: number, total: number) => string;
    sound: (on: boolean) => string;
    sfxVolume: (percent: number) => string;
    uiVolume: (percent: number) => string;
    musicVolume: (percent: number) => string;
    effects: (on: boolean) => string;
    autoSave: (on: boolean) => string;
    autoSaveDetail: string;
    tips: (on: boolean) => string;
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
  help: HelpTexts;
  /** Only in the terminal version: the web has nothing to exit from. */
  terminal: { exit: string; goodbye: string };
  lines: {
    willBeLost: (name: string, level: number) => string;
    areYouSure: string;
    pickHero: string;
    deleteWho: string;
    nameStory: string[];
    /** Only in games with races. */
    raceStory?: string[];
    subraceStory?: string[];
    /** Only in games with genders. */
    genderStory?: string[];
    classStory: string[];
    bagEmpty: string;
    /** "Equip Axe (1d10+2)". */
    equip: (weapon: string) => string;
    equipNow: string;
    logEmpty: string;
    /** Exit option: walk to a neighbouring room. */
    walkTo: (room: string) => string;
    /** Option: talk to an NPC in the room. */
    talkTo: (npc: string) => string;
    /** Option: open the shop of an NPC in the room. */
    tradeWith: (npc: string) => string;
    /** Typed to turn a quest down, besides its button. */
    declineCommand: string;
    /** What a quest asks for, when the game's texts don't label it. */
    objective: {
      defeat: (enemy: string, count: number) => string;
      go: (room: string) => string;
      talk: (npc: string) => string;
    };
    /** The journal. */
    quests: {
      empty: string;
      /** Heading of the completed ones. */
      done: string;
      from: (npc: string, room: string) => string;
      ready: (npc: string) => string;
    };
    /** What an NPC gives when the game's texts don't say it, by kind of reward. */
    npcGives: {
      gold: (npc: string, gold: number, total: number) => string;
      item: (npc: string, item: string) => string;
      mana: (npc: string, mp: number) => string;
      xp: (npc: string, xp: number) => string;
    };
    attackTarget: (enemy: string) => string;
    /** A skill or spell aimed at an enemy: "Firebolt Goblin 2". */
    useOn: (name: string, enemy: string) => string;
    /** Questions of the battle menus. */
    attackWho: string;
    useOnWho: (name: string) => string;
    useOnAnyone: (name: string) => string;
    /** A spell with several hits: which one is being aimed, and at whom the ones before went ("" for the first). */
    splitWho: (name: string, n: number, hits: number, aimed: string) => string;
    /** All the hits left at the last enemy picked. */
    restAt: (enemy: string) => string;
    pickSkill: string;
    pickSpell: string;
    /** Encounter: what to do, and what each choice means. */
    fightOrSneak: string;
    fightTip: string;
    /** `foe`: the enemy with the best ears, whom the hero has to get past. */
    sneakChance: (percent: number, foe?: string) => string;
    sneakTip: string;
    /** Name of the info button next to an option. */
    moreAbout: (option: string) => string;
    /** The room before an undefeated boss. */
    bossNear: string;
    /** "Second Wind (1 left)". */
    usesLeft: (skill: string, left: number) => string;
    usePotion: (potion: string) => string;
    throwItem: (item: string) => string;
    reactionsDetail: string;
    /** Recommended levels of the area behind an exit. */
    areaLevels: (area: string, from: number, to: number) => string;
    /** Joins several names: "Goblin 1, Wolf and Orc". */
    list: (names: string[]) => string;
  };
  map: {
    /** What the marks of the map mean. */
    legend: (you: string, visited: string, seen: string) => string;
    camp: string;
    boss: string;
    /** Another way out of a room, besides the ones the lines draw. */
    alsoTo: (rooms: string) => string;
  };
  sheet: {
    /** Where the hero is: "Boot Sector · Cold Start". */
    /** Who a hero is, in the list of heroes. No `race` in games without them. */
    hero: (race: string | undefined, className: string, level: number) => string;
    location: (area: string, scenario: string) => string;
    character: (name: string, level: number) => string;
    race: (name: string) => string;
    gender: (name: string) => string;
    class: (name: string) => string;
    /** What a race adds, one by one; `none` if it adds nothing. */
    raceBonus: Record<"hpPerLevel" | "mpPerLevel" | "initiative" | "armor" | "attackBonus", (bonus: string) => string> & { none: string };
    /** What damage types do to a race: `types` is a list of their names. */
    raceDefense: Record<"weak" | "resists" | "immune" | "absorbs", (types: string) => string>;
    /** On a hit its target absorbed: the HP it got back. */
    hitHealed: (hp: number) => string;
    /** How much of any healing a race gets, as a percentage. */
    raceHealing: (percent: number) => string;
    raceRegenHp: (percent: number) => string;
    raceRegenMp: (percent: number) => string;
    /** "never paralyzed": the conditions a race never gets. */
    raceNever: (conditions: string) => string;
    defenses: (list: string) => string;
    titles: (list: string) => string;
    hp: (hp: number, max: number) => string;
    mp: (mp: number, max: number) => string;
    spellCost: (name: string, cost: number) => string;
    /** A skill or spell that costs HP: "Blood Bolt (3 HP)". */
    hpCost: (name: string, hp: number) => string;
    /** Names only; the details have their own screen. */
    /** "Action Surge (1 per battle): …"; no uses for the ones without a limit. */
    skill: (name: string, uses: number | null, description: string) => string;
    hidden: string;
    marked: string;
    /** The built-in conditions' names; a game's own come from its texts. */
    conditions: Partial<Record<Condition, string>>;
    aiming: string;
    /** What the hero is, while they are a beast. */
    form: (name: string) => string;
    tempHp: (hp: number) => string;
    /** The spell the hero keeps up. */
    concentration: (spell: string) => string;
    /** The die they keep for a roll that fails. */
    inspired: (dice: string) => string;
    noReactions: string;
    /** A spell the hero will learn: "Level 3: Sleep". */
    learnedAt: (level: number, name: string) => string;
    /** Amount of MP: "40 MP". */
    manaAmount: (mp: number) => string;
    attackBonus: (bonus: number, attacks: number) => string;
    ac: (ac: number) => string;
    /** The saves the class is good at: "Constitution +4, Wisdom +4". */
    saves: (list: string) => string;
    /** Each score with its modifier: "STR 16 (+3) · DEX 12 (+1)". */
    stats: (list: string) => string;
    /** For games without stats: the names of their saves. */
    saveNames: Readonly<Record<string, string>>;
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
    /** Extra damage that only comes against some types of enemy, already joined: "against fiend, undead". */
    against: (types: string) => string;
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

/** Keys of `W` are left out of `T`, at any depth. Functions and lists are whole values. */
type Without<T, W> = {
  [K in keyof T as K extends keyof W ? (IsBranch<W[K]> extends true ? K : never) : K]: K extends keyof W ? Without<T[K], W[K]> : T[K];
};

type IsBranch<V> = V extends ((...args: never[]) => unknown) | readonly unknown[] ? false : V extends object ? true : false;

/** What every game shares: a `Locale` without what the game's package writes (its words, story and content). */
export interface GenericLocale {
  // A game may write over some button labels, but the app has all of them.
  ui: Without<UiTexts, Omit<GameWords["ui"], "options">>;
  feedback: Without<FeedbackTexts, GameWords["feedback"]>;
  messages: Omit<MessageTexts, StoryKey>;
}

export type GenericUiTexts = GenericLocale["ui"];
export type GenericFeedbackTexts = GenericLocale["feedback"];
export type GenericMessageTexts = GenericLocale["messages"];
