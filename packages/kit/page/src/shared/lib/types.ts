import type { Direction } from "@terminal-void/engine";
export type Path = readonly string[];
export type TextValue = string | string[];

export interface Problem {
  level: "error" | "warning";
  where: string;
  message: string;
}

/** A text of the game with what each language says there: `null` if nothing yet. */
/** One more attack an enemy may make instead of its own (a goblin's Shortbow): `name` is a key of `content.attacks`. */
/** What a hit may leave on the hero: a condition, unless they save against `dc`. */
export interface OnHitData {
  condition?: string;
  /** An id of data/stats.json. */
  save?: string;
  dc?: number;
}

/** Better or worse d20s. */
export type Edge = "advantage" | "disadvantage";
/** How a condition ends: at the start of its next turn, by a save, when hurt, after the next attack against it, or after some turns. */
export type ConditionEnd = "ownTurn" | "save" | "damage" | "attacked" | { turns: number };
/** What a condition does (the engine's ConditionStats), as its file has it. */
export interface ConditionData {
  attacksAgainst?: Edge | { melee?: Edge; ranged?: Edge };
  ownAttacks?: Edge;
  checks?: "disadvantage";
  saves?: Readonly<Record<string, "disadvantage" | "fail">>;
  skipsTurn?: boolean;
  noReactions?: boolean;
  cantAttack?: boolean;
  cantFlee?: boolean;
  meleeCrits?: boolean;
  /** Added to the damage of its attacks. */
  damageBonus?: number;
  /** An id of data/stats.json: its modifier goes on the weapon attack rolls. */
  attackStat?: string;
  /** Its spells that roll to attack. */
  spellAttacks?: Edge;
  /** Added to the DC of its spells. */
  spellDc?: number;
  /** Damage types it takes less of while it lasts: a list (the game's rule), or how much by type in percent. */
  resists?: readonly string[] | Readonly<Record<string, number>>;
  /** Dice as text ("1d4"), and its damage type. */
  hurts?: { dice?: string; damageType?: string };
  ends?: readonly ConditionEnd[];
}

/** From afar (a shortbow: a prone hero is harder to hit), and what its hits may leave. */
/** Damage of one type on top of a hit: `{ "damage": "1d4", "damageType": "nature" }`. */
export interface DamagePartData {
  damage: string;
  damageType: string;
  /** Ids of data/enemyTypes.json: only against them. */
  against?: readonly string[];
}

export interface AttackRiders {
  ranged?: boolean;
  onHit?: OnHitData;
  extraDamage?: readonly DamagePartData[];
}

export interface OtherAttack extends AttackRiders {
  name?: string;
  damage?: string;
  damageType?: string;
  /** The attack's own bonus, if missing. */
  bonus?: number;
}

export interface TextRow {
  path: Path;
  blanks: readonly string[];
  values: Record<string, TextValue | null>;
}

export type Show = "text" | "both" | "icon";

/** An option as look.json has it, in parts. */
export interface OptionParts {
  show?: string | undefined;
  wide?: boolean | undefined;
  icon?: readonly string[] | undefined;
  size?: number | undefined;
}

/** `null`: look.json doesn't say it. */
export interface Menus {
  options: Record<string, unknown> | null;
  campOnly: string[] | null;
  /** Options no menu has. */
  hiddenOptions: string[] | null;
  /** How the groups of options in the corners of the screen look, as look.json has it. */
  layout: Record<string, unknown> | null;
  autoSave: boolean | null;
  /** Screen (or group) → the id of the song that loops on it. */
  songs: Record<string, string> | null;
  /** Screens with no background picture at all. */
  blackScreens: string[] | null;
  /** Screens shaded only behind the menu. */
  shadeMenuOnly: string[] | null;
  /** Whether a new hero is asked the name after the race, gender and class. */
  colors: Record<string, unknown>;
  icons: Record<string, readonly string[]>;
  keepText: readonly string[];
  campOptions: readonly string[];
  hideableOptions: readonly string[];
}

export interface RoomData {
  scenario: string;
  exits: readonly string[];
  /** By exit, the way it goes; one exit per direction. */
  directions?: Readonly<Record<string, Direction>>;
  feature?: string;
  boss?: string;
  /** false: the hero can't make camp here. */
  canCamp?: boolean;
  /** true: nothing happens here. */
  quiet?: boolean;
  /** Heroes may spar here (see `sparWith`). */
  spar?: SparData;
}

/** How sparring goes in a room; what is left out is the game's default (the engine's `SPAR_DEFAULTS`). */
export interface SparData {
  /** The opponent's level compared with the hero's, from and to. */
  levels?: readonly [number, number];
  /** Enemies to spar against, one picked each fight, instead of a made-up hero; `levels` then doesn't count. */
  enemies?: readonly string[];
  onLoss?: "keep" | "respawn";
  /** Share of the XP to the next level a win gives. */
  xpShare?: number;
}

export type Point = readonly [number, number];
export type Places = Readonly<Record<string, Point>>;

export interface GameMap {
  rooms: Readonly<Record<string, RoomData>>;
  scenarios: Readonly<Record<string, { area: string }>>;
  areas: readonly string[];
  features: readonly string[];
  /** The enemies that can wait in a room. */
  bosses: readonly string[];
  startRoom: string | null;
  /** Where the maker put the rooms, if they moved any. */
  places: Places | null;
}

/** By file of data/, what it holds. */
export type GameTables = Readonly<Record<string, unknown>>;

// The rows as their files have them: dice are texts, and anything may be missing.

/** The damage types that hurt it more, less, nothing, or heal it. Ids of data/damageTypes.json. */
export interface DefensesData {
  /** A list (the game's rule), or how much more in percent by type. */
  weak?: readonly string[] | Readonly<Record<string, number>>;
  /** A list (the game's rule), or how much less in percent by type. */
  resists?: readonly string[] | Readonly<Record<string, number>>;
  immune?: readonly string[];
  absorbs?: readonly string[];
}
export type Defense = "weak" | "resists" | "immune" | "absorbs";
/** Only its id and its texts for now. */
export type DamageTypeData = Record<string, unknown>;
/** An stat has no numbers: its name and short name are in the texts. */
export type StatData = Record<string, unknown>;

/** A d20 check of data/checks.json. `expert` is the old way: the studio leaves it as it is. */
export interface CheckData {
  target?: number;
  /** An id of data/stats.json: its modifier goes on the roll. Without one, the rules' check bonus does. */
  stat?: string;
  /** Another check: the enemies roll it against this one. */
  opposedBy?: string;
  expert?: string;
}
export interface EnemyTypeData extends DefensesData {
  /** How much of any healing they get; 1 if missing. */
  healing?: number;
  sleepless?: boolean;
  /** MP its enemies get back each turn. */
  regeneratesMp?: number;
}
/** When a mechanic fires: every field given has to hold. */
export interface MechanicWhen {
  /** From 0 to 1: its HP is at this share or less. */
  hpBelow?: number;
  fromRound?: number;
  alone?: boolean;
  mpAtLeast?: number;
}
export type MechanicCost = "free" | "bonus" | "action";
/** What an enemy does by itself: a spell (`cast`) or a skill (`use`) when the condition holds. */
export interface MechanicData {
  when?: MechanicWhen;
  cast?: string;
  use?: string;
  uses?: number;
  cost?: MechanicCost;
  /** It uses the spell or skill for real: its MP, HP and turn. Then `cost` is ignored. */
  pays?: boolean;
}
export interface EnemyData extends DefensesData {
  /** An id of data/enemyTypes.json. */
  type?: string;
  /** Damage types that stop its regeneration. */
  stoppedBy?: readonly string[];
  hp?: number;
  ac?: number;
  initiative?: number;
  attack?: AttackRiders & { bonus?: number; damage?: string; count?: number; damageType?: string; name?: string; or?: readonly OtherAttack[] };
  /** Scores by stat id, 1 to 30; 10 when missing. */
  stats?: Readonly<Record<string, number>>;
  /** Its bonus in some checks, by id of data/checks.json (a goblin's sneak: 6). */
  checks?: Readonly<Record<string, number>>;
  /** Saves it is good at: its challenge rating adds proficiency to them. */
  saves?: readonly string[];
  regenerates?: number;
  /** MP it gets back at the start of each turn, up to its `mp`. */
  regeneratesMp?: number;
  sleepless?: boolean;
  boss?: boolean;
  /** The last boss: beating it ends the story. */
  final?: boolean;
  /** Conditions it never gets. */
  conditionImmunities?: readonly string[];
  /** Ids of data/skills.json. */
  skills?: readonly string[];
  /** Ids of data/scenarios.json: its areas' groups bring it only there. Without them, everywhere in its areas. */
  scenarios?: readonly string[];
  /** Ids of data/spells.json. */
  spells?: readonly string[];
  mp?: number;
  spellDc?: number;
  xpReward?: number;
  goldReward?: number;
  drops?: readonly DropData[];
  mechanics?: readonly MechanicData[];
}
export interface DropData {
  item: string;
  /** From 0 to 1. */
  chance: number;
}
export type ItemType = "weapon" | "potion" | "throwable";
/** What it can have goes with its type: `effect` for a potion, `damage` and `damageType` for a throwable, the rest for a weapon. */
export interface ItemData {
  type?: ItemType;
  effect?: { hp?: string; mp?: string };
  class?: string;
  damage?: string;
  bonus?: number;
  crit?: number;
  /** From afar (a bow). */
  ranged?: boolean;
  spellBonus?: number;
  damageType?: string;
  extraDamage?: readonly DamagePartData[];
}
export interface ClassData {
  hitDie?: number;
  initiative?: number;
  /** [from this level, AC] */
  armor?: readonly (readonly [number, number])[];
  attackBonus?: number;
  /** The most the armor stat (DEX) adds to AC. */
  armorStatMax?: number;
  /** An id of data/stats.json: weapon attacks, damage and spells. */
  mainStat?: string;
  /** What its new heroes carry besides the weapon: item id → how many. */
  startingItems?: Readonly<Record<string, number>>;
  hpPerLevel?: number;
  mpPerLevel?: number;
  /** Ids of data/stats.json ("dex", "con" or "wis" in a game without it). */
  saves?: readonly string[];
  /** Scores 1 to 30 by stat; 10 if missing. */
  stats?: Readonly<Record<string, number>>;
  /** The checks it is good at, by id of data/checks.json. */
  checks?: Readonly<Record<string, CheckLevel>>;
}
/** How good a class or a race makes its heroes at a check. */
export type CheckLevel = "proficient" | "expert";
export interface RaceData extends DefensesData {
  /** It is a subrace of this race. */
  of?: string;
  /** Whole numbers added to the scores of the class, by stat. */
  stats?: Readonly<Record<string, number>>;
  hpPerLevel?: number;
  mpPerLevel?: number;
  initiative?: number;
  armor?: number;
  attackBonus?: number;
  /** How much of any healing the hero gets, above 0; 1 if missing. */
  healing?: number;
  /** How much of any MP got back the hero gets, 0 or more; 1 if missing. */
  mpRegen?: number;
  /** Share of its max HP back each turn in battle, above 0 up to 1. */
  regeneratesHp?: number;
  /** The same for MP. */
  regeneratesMp?: number;
  /** False: no hero can be of it, only enemies. A subrace has its own. */
  playable?: boolean;
  /** Its heroes save against spells with advantage. */
  magicResistance?: boolean;
  /** Added to its heroes' saves against spells. */
  spellSaves?: number;
  /** Conditions its heroes never get ("prone", "paralyzed"). */
  conditionImmunities?: readonly string[];
  /** What its new heroes carry, on top of their class's: item id → how many. */
  startingItems?: Readonly<Record<string, number>>;
  /** The checks its heroes are good at, on top of their class's: the best of the two counts. */
  checks?: Readonly<Record<string, CheckLevel>>;
}
export type SkillCost = "action" | "bonus" | "free" | "passive" | "reaction";
export interface SkillData {
  /** The classes that learn it, with the level each does; none: only enemies that list it. */
  classes?: Readonly<Record<string, number>>;
  cost?: SkillCost;
  /** In one battle. */
  uses?: UsesData;
  /** The skill whose uses it spends, in place of its own. */
  sharesUses?: string;
  /** How many of those uses it takes each time; 1 if missing. */
  spends?: number;
  /** What it costs in HP. */
  hp?: number;
  /** From 0 to 1: only at this share of its HP or less. */
  below?: number;
  /** The blocks: `summon` has `enemies`, `heal` has `dice`… */
  effects?: readonly BlockData[];
}
/** A fixed number, or one that grows: `perLevel` for each level plus the modifier of `stat`. */
export type UsesData = number | { perLevel?: number; stat?: string };
/** Dice or enemy ids by the level they come at. */
export type ByLevel = Readonly<Record<string, string>>;
/** A reduced hit sent back: a save, or these dice; `spends` is the skill that pays. */
export interface SendsBackData {
  dice?: string;
  byLevel?: ByLevel;
  stat?: string;
  save?: string;
  dcStat?: string;
  spends?: string;
}

/** The tables whose rows say what they do with effects. */
export type MoveTable = "skills" | "spells";

/** One effect of a skill or a spell, as its file has it: each kind (`do`) has some of these. */
export interface BlockData {
  do?: string;
  enemies?: readonly string[];
  dice?: string;
  perLevel?: number;
  count?: number;
  check?: string;
  /** "attack": damage that rolls to hit. */
  roll?: string;
  /** The lowest d20 that is a critical hit. */
  critFrom?: number;
  /** What a lower d20 counts as. */
  atLeast?: number;
  /** "advantage" or "disadvantage". */
  gives?: string;
  /** What it waits for: "advantage", "marked", "wounded" or "pack". */
  if?: string;
  oncePerTurn?: boolean;
  moreDieEvery?: number;
  perAction?: number;
  target?: number;
  when?: string;
  while?: string;
  takes?: number;
  condition?: string;
  stat?: string;
  damageType?: string;
  spells?: boolean;
  upTo?: number;
  points?: boolean;
  damage?: string;
  byLevel?: ByLevel;
  forms?: ByLevel;
  temporary?: boolean;
  spell?: string;
  base?: number;
  stats?: readonly string[];
  types?: readonly string[];
  /** Spells that do nothing to the hero while the shield is up. */
  stops?: readonly string[];
  /** Who it is for: "self", "ally", "enemy" or "enemies"; what its kind says if missing. */
  to?: string;
  /** The condition it turns into if its creature fails the save again. */
  becomes?: string;
  /** Several: the best one of who saves. */
  save?: string | readonly string[];
  dcStat?: string;
  onSave?: "none";
  /** From 0 to 1: of the damage of the hit. */
  share?: number;
  /** Armor against a hit. */
  ac?: number;
  hits?: number;
  maxTargets?: number;
  extraDamage?: readonly DamagePartData[];
  /** What the attacker risks when nothing is left of a reduced hit. */
  sendsBack?: SendsBackData;
}
export interface SpellData {
  /** The classes that learn it, with the level each does; none: only enemies that cast it. */
  classes?: Readonly<Record<string, number>>;
  /** MP. */
  cost?: number;
  /** HP it costs too. */
  hp?: number;
  /** Cast by itself: against a hit, or at who hurt the hero. */
  reaction?: boolean;
  /** Takes the bonus action, not the action. */
  bonusAction?: boolean;
  /** true: one more die as the hero grows; "hits": one more hit. */
  cantrip?: boolean | "hits";
  concentration?: boolean;
  /** Only with `concentration`. */
  repeats?: boolean;
  afterHit?: "melee" | "any";
  /** What it does, as in skills. */
  effects?: readonly BlockData[];
}
/** Enemies that show up together. Without levels, always. */
export interface GroupData {
  enemies?: readonly string[];
  minLevel?: number;
  maxLevel?: number;
  /** How often, next to the rest: 1 if missing. */
  weight?: number;
  /** Scenarios and rooms of its area where it shows up (either): with neither, all of its area. */
  scenarios?: readonly string[];
  rooms?: readonly string[];
}
export interface AreaData {
  /** The recommended ones, first and last. */
  levels?: readonly [number, number];
  groups?: readonly GroupData[];
}
export interface ScenarioData {
  area?: string;
}
export interface NpcData {
  room?: string;
  race?: string;
  gender?: string;
  class?: string;
  shop?: readonly string[];
  gives?: readonly unknown[];
  quests?: readonly string[];
}
export type ObjectiveKind = "defeat" | "go" | "talk";
/** One of `defeat`, `go` and `talk`; `count` only with `defeat`. */
export interface ObjectiveData {
  defeat?: string;
  go?: string;
  talk?: string;
  count?: number;
}
export interface QuestData {
  objectives?: readonly unknown[];
  inOrder?: boolean;
  deliver?: boolean;
  declinable?: boolean;
  after?: readonly string[];
  /** Only heroes of these classes are offered it; none: any. */
  classes?: readonly string[];
  /** Only heroes of these races (a subrace counts as its race); none: any. */
  races?: readonly string[];
  /** Offered from this level; none: from the first. */
  minLevel?: number;
  rewards?: readonly unknown[];
}
/** Kinds of pictures: the folders of `pictures/`. Those of things are their tables. */
export type PictureKind = ThingTable | "screens" | "icons";

export type ThingTable = "areas" | "scenarios" | "npcs" | "enemies" | "skills" | "spells" | "items" | "classes" | "races" | "genders" | "stats" | "checks" | "damageTypes" | "enemyTypes" | "conditions" | "quests";

export interface DataTable {
  name: string;
  columns: string[];
  rows: { id: string; name: string; cells: string[] }[];
}

/** What the studio's server tells of the game. */
export interface Project {
  name: string;
  tables: DataTable[];
  settings: [string, string][];
  rules: [string, string][];
  problems: Problem[];
  editing: Editing;
}

/** What can be changed. */
export interface Editing {
  langs: string[];
  /** The one players start with. */
  mainLang: string | null;
  /** The one the maker writes in now. */
  lang: string | null;
  texts: TextRow[];
  /** `null`: look.json can't be read. */
  menus: Menus | null;
  /** Without the tables that can't be read. */
  data: GameTables;
  /** Where the maker put the rooms, if they moved any. */
  places: Places | null;
  /** look.json's credits; `null` when it has none it can read. */
  credits: readonly string[] | null;
  /** Where the maker put the screens, in columns and rows, if they moved any. */
  screenPlaces: Places | null;
  /** By kind and id, the address of each picture. */
  pictures: Readonly<Record<string, Readonly<Record<string, string>>>>;
  /** By id, the address of each song. */
  songs: Readonly<Record<string, string>>;
}

/** In `value` and `was`, `null` is "nothing there". */
export interface Edit {
  file: string;
  path: Path;
  value: unknown;
  was: unknown;
  /** What comes after what is taken out, so undoing puts it back in its place. */
  next?: string;
}

/** What is saved, and undone, together. */
export interface Change {
  edits: readonly Edit[];
  /** What it is called when it is undone. */
  label: string;
}

/** `conflict`: the file changed meanwhile, and says `now`. */
export type Result = { ok: true } | { ok: false; error: string; conflict: boolean; now?: unknown };

/** As the backend tells it: which language to write in is a choice of the page. */
export type ReadProject = Omit<Project, "editing"> & { editing: Omit<Editing, "lang"> };

/**
 * Where the game's folder is: the Node server of `terminal-void studio` (`httpBackend`), and later the desktop app. The page knows only
 * this. Pictures come in the project as addresses the page can show.
 */
export interface StudioBackend {
  readProject: () => Promise<ReadProject>;
  /** All of them or none. Never throws: `Result` says what went wrong. */
  applyEdits: (change: Pick<Change, "edits">) => Promise<Result>;
  /** Starts the game. Its address, to open in a tab; nothing when the backend shows it itself (`playsInTab` false). */
  play: () => Promise<string | undefined>;
  /** The game opens in a browser tab, which has to be opened right on the click. */
  playsInTab: boolean;
  /** Calls back each time the game's files change; returns how to stop. */
  onFilesChanged: (listener: () => void) => () => void;
  /** Puts `file` as the picture of a thing (`kind`: areas, enemies…), or takes it away with `null`. Never throws. Missing where pictures can't be written. */
  setPicture?: (kind: string, id: string, file: File | null) => Promise<Result>;
  /** Puts `file` as the song `id`. Never throws. Missing where songs can't be written. */
  setSong?: (id: string, file: File) => Promise<Result>;
  /** Opens a web page outside the studio (the browser's tab, or the system's browser). */
  openLink: (url: string) => void;
  /** Closes this game, to pick another. Missing where the studio is of one game only. */
  leave?: () => void;
}

/** What is written and not saved yet. `now`: what the file says, if it changed meanwhile. */
export interface Draft {
  text: string;
  was: TextValue | null;
  now?: TextValue | null;
}

export type ViewId = "map" | ThingTable | "names" | "screens" | "dice" | "data" | "checker" | "settings";

export interface ViewProps {
  project: Project;
  view: ViewId;
  /** What is open in it, from the address: a room, a kind of text. */
  item: string | undefined;
}
