import type { MessageParams } from "@terminal-void/engine";

// --- Languages ---

/** The languages an app can be translated to. A game offers the ones it has texts for. */
export type LangCode = "en" | "es";

/** Message params after names are resolved to text. */
export type Resolved<P> = { [K in keyof P]: NonNullable<P[K]> extends number ? number : string };

// --- Content: the names and descriptions of what the game's data declares ---

/** The words of something to try in a room. */
export interface BaseFeatureTexts {
  name: string;
  /** Line of the room that has it. */
  here: string;
  /** Option that tries it, and what it means: the chance, what a failure can cost and whether the hero uses magic. */
  option: string;
  /** The options of its `orChecks`, by check id (pick the lock). */
  options?: Readonly<Record<string, string>>;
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

export type AnyFeatureTexts = BaseFeatureTexts & Partial<FeatureRewardTexts>;

/** What players read about a skill; `used` is what happens when an enemy uses it (names already resolved). */
export interface SkillTexts {
  name: string;
  description: string;
  used?: (p: Resolved<MessageParams["boss.raises"]>) => string;
}

/** What players read about a spell; `used` is what happens when an enemy casts a summon spell (names already resolved). */
export interface SpellTexts {
  name: string;
  description: (dice: string) => string;
  used?: (p: Resolved<MessageParams["boss.raises"]>) => string;
}

/** A condition's name and what it does, for players; its battle lines are optional (without one, the app says it its own way). Names already resolved. */
export interface ConditionTexts {
  name: string;
  description: string;
  gain?: (p: { target: string }) => string;
  resist?: (p: { target: string }) => string;
  stays?: (p: { target: string }) => string;
  end?: (p: { target: string }) => string;
  hurts?: (p: { target: string; damage: number }) => string;
}

/** A name with what it is, in a few words. */
export interface NamedTexts {
  name: string;
  description?: string;
}

/** An attack's name, and the line its hits say in place of the app's: "{enemy} bites {target}: {damage} damage." */
export interface AttackTexts {
  name: string;
  used?: (p: { enemy: string; target: string; damage: number }) => string;
}

/**
 * A quest's words. `offer`: what its giver says, line after line, before the hero answers. `talk`: by NPC id, what one says when
 * talking to it is an objective. `objectives`: a label for each one, instead of the app's.
 */
export interface QuestTexts {
  name: string;
  description?: string;
  offer: string[];
  reminder?: string;
  done?: string;
  talk?: Record<string, string>;
  objectives?: string[];
}

/** Ids are plain text here. A game narrows them with its own, so a missing text doesn't compile. */
export interface ContentTexts {
  /** A name, or a name and what players read about it in battle. */
  enemies: Record<string, string | NamedTexts>;
  spells: Record<string, SpellTexts>;
  skills: Record<string, SkillTexts>;
  /** Potions say what they do; the numbers of a weapon are shown by themselves. */
  items: Record<string, { name: string; description?: string }>;
  classes: Record<string, string>;
  /** Only in games with races. */
  races?: Record<string, string>;
  /** Only in games with genders. */
  genders?: Record<string, string>;
  /** Only in games with damage types: a name, or a name and what it is. */
  damageTypes?: Record<string, string | NamedTexts>;
  /** Only in games with enemy types: a name, or a name and what it is. */
  enemyTypes?: Record<string, string | NamedTexts>;
  /** Only in games with a `conditions` table. */
  conditions?: Record<string, ConditionTexts>;
  /** Only in games with stats: the name, its short form ("Strength", "STR") and what it is for, for the studio. */
  stats?: Record<string, { name: string; short: string; description?: string }>;
  /** The names of enemies' attacks (Bite, Scimitar): the keys their `attack.name` and `attack.or` use. With `used`, the line a hit says. */
  attacks?: Record<string, string | AttackTexts>;
  /** By gender, the names that a language says another way: "Maga", "Enana". Without one, the usual name is shown. */
  byGender?: Record<string, { classes?: Record<string, string>; races?: Record<string, string>; titles?: Record<string, string> }>;
  titles: Record<string, string>;
  areas: Record<string, string>;
  scenarios: Record<string, string>;
  rooms: Record<string, { name: string; description: string }>;
  features: Record<string, AnyFeatureTexts>;
  /** Only in games with `npcs`. Without a `name`, the dictionary names it. `lines`: what it says, one picked each time; `after`: the same, once its quests are done. */
  npcs?: Record<string, { name?: string; description?: string; lines?: string[]; after?: string[] }>;
  /** Only in games with `quests`. */
  quests?: Record<string, QuestTexts>;
}

// --- Story: engine messages that tell this game's story ---

export type StoryKey =
  | "game.waiting"
  | "explore.surprise.1"
  | "explore.battle.1" | "explore.battle.2"
  | "explore.treasure.1" | "explore.treasure.2"
  | "explore.nothing.1" | "explore.nothing.2" | "explore.nothing.3"
  | "boss.intro.1" | "boss.intro.2" | "boss.appears" | "boss.loot"
  | "boss.ending.1" | "boss.ending.2" | "boss.ending.3" | "boss.title" | "boss.after"
  | "camp.made";

export type StoryTexts = { [K in StoryKey]: (p: Resolved<MessageParams[K]>) => string };

// --- Words: the app's own texts that name this world ---

/** Same shape as the app's texts, with only the keys that belong to the game. */
export interface GameWords {
  ui: {
    titles: { title: string };
    settings: {
      /** Asked the first time the game is opened. */
      firstSpeed: { title: string; sample: (speed: string) => string };
      /** Name of the `check` dice. */
      kinds: { check: string };
    };
    /** Dialog for a new version. `steps`: reboot sequence, typed line by line. */
    update: { story: string[]; steps: (hero: string | null) => string[] };
    /** Only in the terminal version. */
    terminal: { goodbye: string };
    lines: {
      nameStory: string[];
      classStory: string[];
      /** Only in games with races. */
      raceStory?: string[];
      /** Only in games with subraces: after picking a race that has some. */
      subraceStory?: string[];
      /** Only in games with genders. */
      genderStory?: string[];
      /** The room before an undefeated boss. */
      bossNear: string;
      reactionsDetail: string;
    };
    /** Button labels the game writes over the app's own, by the app's key (`continueGame`, `makeCamp`…). */
    options?: Readonly<Record<string, string>>;
  };
  feedback: { updated: () => string };
  /** What the descriptions of skills say for `{advantage}` and `{disadvantage}`. Only in games that use them. */
  rolls?: { advantage: string; disadvantage: string };
}

export interface GameTexts {
  content: ContentTexts;
  story: StoryTexts;
  words: GameWords;
}

// --- Colors, font and icons ---

/** `dice`: rolls and thresholds, apart from the story text. */
export type ColorToken = "bg" | "fg" | "dim" | "accent" | "good" | "bad" | "warn" | "story" | "dice";

export interface GameFont {
  family: string;
  /** A .woff2 file inside the game's `public/`. */
  file: string;
}

export interface AppIcon {
  /** File inside the game's `public/`. */
  src: string;
  sizes: string;
  type: string;
  purpose: "any" | "maskable" | "monochrome";
}

export interface GameIcons {
  /** Browser tab and iPhone home screen. */
  page: { src: string; type: string };
  /** The installed app. */
  app: readonly AppIcon[];
}

/** The part that needs no asset files: the page, the manifest and the offline cache are made from it. */
export interface AppLook {
  /** Names the saved data and the offline cache. Changing it loses the players' games. */
  id: string;
  name: string;
  shortName: string;
  description: string;
  colors: Record<ColorToken, string>;
  /** Without it, the system's monospace font. */
  font?: GameFont;
  icons: GameIcons;
}

// --- Pictures, elements and sounds ---

export interface AreaPicture {
  src: string;
  /** CSS object-position: which part stays in view when a phone crops the sides. */
  focus: string;
}

export interface EnemyPicture {
  src: string;
  /** Height next to the tallest one (1), so a small monster looks small beside a big one. */
  height: number;
}

/** A square picture: the head and shoulders of someone of that race or class, or an item. */
export interface SquarePicture {
  src: string;
}

export interface GamePictures {
  areas: Record<string, AreaPicture>;
  enemies: Record<string, EnemyPicture>;
  /** By race and gender ("elf_female"), or by race for all of them ("elf"). Shown while making a hero and on the character sheet. */
  races?: Record<string, SquarePicture>;
  /** The same by class. Shown while picking it and, in games without portraits of races, on the character sheet. */
  classes?: Record<string, SquarePicture>;
  /** Any item may have one. Shown in the shop and in the bag. */
  items?: Record<string, SquarePicture>;
  /** Any skill may have one. Shown beside it in the battle menu. */
  skills?: Record<string, SquarePicture>;
  /** Any spell may have one. Shown beside it in the battle menu. */
  spells?: Record<string, SquarePicture>;
  /** Any damage type may have one: an icon for it in the studio. */
  damageTypes?: Record<string, SquarePicture>;
  /** Any enemy type may have one: an icon for it in the studio. */
  enemyTypes?: Record<string, SquarePicture>;
  /** Any condition may have one: an icon for it in the studio. */
  conditions?: Record<string, SquarePicture>;
  /** Any NPC may have one: a portrait, shown when it talks. */
  npcs?: Record<string, SquarePicture>;
  /** Any scenario may have one: the background while the hero is in one of its rooms, over its area's. */
  scenarios?: Record<string, AreaPicture>;
  /** Any screen of the app may have one (ids in `SCREEN_IDS`): its background; on the menu the place's comes first. */
  screens?: Record<string, AreaPicture>;
  /** Any option of the menus may have one (`pictures/icons/<option>`): shown as its icon, over any drawing. An svg takes the color of the text. */
  icons?: Partial<Record<OptionIcon, SquarePicture>>;
}

/** What a spell is made of: decides its sound and its color. A game gives one to each damage type (`damageElements`); spells with none are "force". */
export type Element = "fire" | "cold" | "force" | "dark" | "lightning" | "holy";

export type SoundKey =
  | "hit" | "crit" | "miss" | "hurt" | "heal" | "mana" | "shield" | "fall" | "levelUp" | "treasure" | "boss" | "defeat"
  | "step" | "alert" | "fight" | "turn" | "flee" | "fleeFailed" | "coins" | "equip" | "save"
  | "type" | "move" | "select" | "mapOpen" | "mapClose"
  | Element;

/** One synthesized note. */
export interface Note {
  frequency: number;
  durationMs: number;
  gain: number;
  waveform: "sine" | "square" | "sawtooth" | "triangle";
  delayMs: number;
  releaseMs: number;
}

// --- Battle menu ---

/** A top-level option of the battle menu. `potions`: one per kind carried. `reactions`: the on/off switch. */
export type BattleMove = "attack" | "skills" | "spells" | "potions" | "flee" | "reactions" | "endTurn";

// --- Options ---

/**
 * An option with an icon. `leave`: walk to another area. `boss`: walk to a room with a boss the hero knows is there.
 * `search`: what there is to try in a room. `accept`, `decline`: the answer to a quest someone offers. `spar`: a practice fight.
 * `goForward`…`goDown`: an exit that has that direction (`back` is the Back button of the menus).
 */
export type OptionIcon =
  | "walk" | "leave" | "boss" | "search" | "camp" | "rest" | "map" | "character" | "inventory" | "shop" | "quests" | "accept" | "decline" | "spar" | "log" | "help" | "save" | "mainMenu" | "back"
  | "continue" | "newGame" | "heroes" | "delete" | "settings" | "credits"
  | "attack" | "skills" | "spells" | "potion" | "flee" | "sneak" | "endTurn"
  | "goForward" | "goBack" | "goLeft" | "goRight" | "goUp" | "goDown";

/** `icon`: only the icon, in a small button at the end of the list. The terminal version always writes the text. */
export type OptionShow = "text" | "both" | "icon";

/**
 * `icon`: a drawing instead of the engine's, 16 texts of 16 characters: "#" is painted in the text's color, "." is not.
 * `wide`: on a phone, a button as wide as the list, instead of two side by side.
 * `size`: the icon's width and height in the menus, in CSS pixels (20 if it isn't said).
 */
export interface OptionLook {
  show?: OptionShow;
  wide?: boolean;
  icon?: readonly string[];
  size?: number;
}

/** `default`: how the options not listed show ("text" if it isn't said). `size`: the icon size of those that don't say theirs. */
export type OptionLooks = { default?: OptionShow; size?: number } & Partial<Record<OptionIcon, OptionShow | OptionLook>>;

/** Options that are both in the game menu and in camp. */
export type CampOption = Extract<OptionIcon, "character" | "inventory" | "log" | "save">;

/** Options a game can take out of its menus. */
export type HideableOption = Extract<OptionIcon, "log">;

/** A corner of the whole screen, where the app puts a group of options. */
export type LayoutCorner = "topLeft" | "topRight" | "bottomLeft" | "bottomRight";

/** Screen widths: `phone` under 640px, `tablet` 640-1023px, `desktop` 1024px and more. */
export type LayoutBreakpoint = "phone" | "tablet" | "desktop";

/**
 * Options the app takes out of the list and puts together in a corner, by what they are about: `system` (map, help, main menu…),
 * `hero` (character, inventory, quests) and `move` (the exits of a room that have a direction, as a pad). The game doesn't choose where.
 */
export type OptionGroup = "system" | "hero" | "move";

/** How a box looks: `background` is a color with its opacity (#rrggbbaa or #rrggbb), `radius` its corners in CSS pixels. */
export interface BoxLook {
  background?: string;
  radius?: number;
}

/** How the groups in the corners look. `corner`: the box of each group. `button`: each option in one. */
export interface OptionLayout {
  corner?: BoxLook;
  button?: BoxLook;
}

// --- The whole look ---

/** At least one language; `defaultLang` is one of them. */
export type GameLanguages = {
  [L in LangCode]: { defaultLang: L; texts: Partial<Record<LangCode, GameTexts>> & Record<L, GameTexts> };
}[LangCode];

export type GameLook = AppLook & GameLanguages & {
  pictures: GamePictures;
  /** Damage type id → element: the sound and color of the spells that deal it. */
  damageElements: Record<string, Element>;
  /** Class id → the battle options listed first, in this order; the rest follow in the usual one. */
  battleOrder?: Record<string, readonly BattleMove[]>;
  /** Which options show an icon, and which ones only that. Without it, all of them are text. */
  options?: OptionLooks;
  /** Options the game menu leaves out, so the hero has to camp for them. Without it, they are in both. */
  campOnly?: readonly CampOption[];
  /** Options no menu has, neither the game menu nor camp. Without it, none. */
  hiddenOptions?: readonly HideableOption[];
  /** How the groups of options in the corners of the screen look. Without it, the app's own look. */
  layout?: OptionLayout;
  /** Screens of the app (ids in `SCREEN_IDS`) with no background picture at all: neither their own nor the place's. Fights still show the place's. Without it, none. */
  blackScreens?: readonly string[];
  /** Screens of the app (ids in `SCREEN_IDS`) where the dark shade that keeps the text readable covers only the menu at the bottom, not the whole text column, so the picture shows above it. Without it, none. */
  shadeMenuOnly?: readonly string[];
  /**
   * A song that loops while a screen is open: screen id (`SCREEN_IDS`) or group (`SCREEN_GROUPS`) → song id, the name of a file of `songs/`
   * (.mp3 or .ogg). A screen's own wins over its group's; one with none is silent, and so are fights. Without it, no music.
   */
  songs?: Readonly<Record<string, string>>;
  /** By id, the address of each file of `songs/`. Not written in look.json: the loader finds them, like the pictures. */
  songFiles?: Readonly<Record<string, string>>;
  /** Whether auto-save starts on. New players are asked about it, with this answer first. Without it, it starts off and nobody is asked. */
  autoSave?: boolean;
  /** Notes that replace a standard sound. */
  sounds?: Partial<Record<SoundKey, Note[]>>;
  /** Extra lines of the credits screen, the same in every language. */
  credits: readonly string[];
};
