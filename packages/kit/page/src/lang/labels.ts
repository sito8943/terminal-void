import type { Path, TextRow } from "@/shared/lib/types";

// What the studio calls things. Anything not listed here still shows, with the name it has in the files.

const LANG_NAMES: Record<string, string> = { en: "English", es: "Español" };

const GROUPS: Record<string, string> = {
  words: "Title and questions",
  story: "Story",
  enemies: "Enemies",
  spells: "Spells",
  skills: "Skills",
  items: "Items",
  classes: "Classes",
  races: "Races",
  stats: "Stats",
  damageTypes: "Damage types",
  enemyTypes: "Enemy types",
  genders: "Genders",
  byGender: "Names that change with the gender",
  titles: "Titles",
  areas: "Areas",
  scenarios: "Scenarios",
  rooms: "Rooms",
  features: "Things in rooms",
};

const PLACES: Record<string, string> = {
  "words.ui.titles.title": "Title of the home screen",
  "words.ui.settings.firstSpeed.title": "First time: how fast should the text be?",
  "words.ui.settings.firstSpeed.sample": "First time: sample line at each speed",
  "words.ui.settings.kinds.check": "Settings: name of the dice for checks",
  "words.ui.update.story": "New version of the game: message",
  "words.ui.update.steps": "New version of the game: steps while it restarts",
  "words.feedback.updated": "New version of the game: when it is done",
  "words.ui.terminal.goodbye": "Goodbye, in the terminal version",
  "words.rolls.advantage": "Skills: what {advantage} says",
  "words.rolls.disadvantage": "Skills: what {disadvantage} says",
  "words.ui.lines.nameStory": "New hero: asking the name",
  "words.ui.lines.raceStory": "New hero: asking the race",
  "words.ui.lines.genderStory": "New hero: asking the gender",
  "words.ui.lines.classStory": "New hero: asking the class",
  "words.ui.lines.bossNear": "In the room before the boss",
  "words.ui.lines.reactionsDetail": "Battle: what the reactions switch does",
  "story.game.waiting": "When a game starts",
  "story.explore.surprise.1": "Ambush",
  "story.explore.battle.1": "Enemies ahead, line 1",
  "story.explore.battle.2": "Enemies ahead, line 2",
  "story.explore.treasure.1": "Treasure, line 1",
  "story.explore.treasure.2": "Treasure, line 2",
  "story.explore.nothing.1": "Nothing happens, line 1",
  "story.explore.nothing.2": "Nothing happens, line 2",
  "story.explore.nothing.3": "Nothing happens, line 3",
  "story.boss.intro.1": "Boss: before the fight, line 1",
  "story.boss.intro.2": "Boss: before the fight, line 2",
  "story.boss.appears": "Boss: it appears",
  "story.boss.loot": "Boss: the weapon it leaves",
  "story.boss.ending.1": "Ending, line 1",
  "story.boss.ending.2": "Ending, line 2",
  "story.boss.ending.3": "Ending, line 3",
  "story.boss.title": "Ending: the hero's new title",
  "story.boss.after": "Ending: playing on",
  "story.camp.made": "Making camp",
};

const PARTS: Record<string, string> = {
  name: "Name",
  description: "Description",
  used: "What players read",
  here: "Line of the room that has it",
  option: "Option to try it",
  detail: "What the option says about it",
  success: "When it works",
  fail: "When it fails",
  "loot.gold": "Reward: gold",
  "loot.item": "Reward: an item",
  "mana.gained": "Reward: MP",
  "mana.full": "Reward: MP, when it is already full",
  "xp.gained": "Reward: XP",
};

const own = (table: Record<string, string>, key: string): string | undefined => (Object.hasOwn(table, key) ? table[key] : undefined);

export const langName = (lang: string): string => own(LANG_NAMES, lang) ?? lang;
export const groupName = (group: string): string => own(GROUPS, group) ?? group;

export interface Place {
  group: string;
  /** Only in the tables: the room, the enemy… it belongs to. */
  id?: string;
  label: string;
}

export function placeOf(path: Path): Place {
  const [part = "", table = "", id, ...rest] = path;
  if (part !== "content") return { group: part, label: own(PLACES, path.join(".")) ?? path.slice(1).join(" · ") };
  if (id === undefined) return { group: table, label: table };
  return { group: table, id, label: own(PARTS, rest.join(".")) ?? (rest.length > 0 ? rest.join(" · ") : "Name") };
}

const FIRST = ["words", "story"];
/** Words and story first, then the tables as the files have them. */
export function groupsOf(rows: readonly Pick<TextRow, "path">[]): string[] {
  const found = [...new Set(rows.map(({ path }) => placeOf(path).group))];
  return [...FIRST.filter((group) => found.includes(group)), ...found.filter((group) => !FIRST.includes(group))];
}

/** The options of the menus, by where players see them. */
export const OPTION_GROUPS: readonly (readonly [string, Readonly<Record<string, string>>])[] = [
  ["Home screen", { continue: "Continue", newGame: "New game", heroes: "Heroes", settings: "Settings", credits: "Credits", delete: "Delete" }],
  [
    "Game menu and camp",
    {
      walk: "Walk to a room",
      leave: "Walk to another area",
      boss: "Walk to the boss",
      search: "Try something in the room",
      camp: "Make camp",
      rest: "Rest",
      map: "Map",
      character: "Character",
      inventory: "Inventory",
      shop: "Shop",
      log: "Log",
      help: "Help",
      save: "Save",
      mainMenu: "Main menu",
      back: "Back",
    },
  ],
  ["Battle", { attack: "Attack", skills: "Skills", spells: "Spells", potion: "Potion", sneak: "Sneak past", flee: "Flee", endTurn: "End turn" }],
];

/** What the studio calls an option of the menus; its id if it is not listed. */
export const optionName = (id: string): string => OPTION_GROUPS.map(([, names]) => own(names, id)).find((name) => name !== undefined) ?? id;
