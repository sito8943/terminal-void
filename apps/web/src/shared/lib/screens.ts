import { SCREEN_GROUPS } from "@terminal-void/look";

/** The group a screen shares its picture and its song in (`newHero` for the steps of a new hero). */
export const groupOf = (screen: string): string | undefined => Object.entries(SCREEN_GROUPS).find(([, members]) => (members as readonly string[]).includes(screen))?.[0];

/** UI screen ids. Battles and encounters are not screens: they are shown whenever the engine is in that phase. */
export const SCREENS = {
  title: "title",
  name: "name",
  /** Only in games with races. */
  race: "race",
  /** Only after a race that has subraces: which of them. Not a step of its own: the race's. */
  subrace: "subrace",
  /** Only in games with genders. */
  gender: "gender",
  class: "class",
  /** Every hero there is, to go on with one. */
  heroes: "heroes",
  /** Which one to delete, and then if they are sure. */
  deleteHero: "deleteHero",
  confirmDelete: "confirmDelete",
  menu: "menu",
  /** "Where to?": the ways out of the room that have no direction. */
  walk: "walk",
  character: "character",
  skills: "skills",
  spells: "spells",
  inventory: "inventory",
  /** The journal: the quests taken and completed. Only in games with quests. */
  quests: "quests",
  shop: "shop",
  map: "map",
  /** Right after buying a weapon: equip it or not. */
  bought: "bought",
  log: "log",
  credits: "credits",
  help: "help",
  /** Asked once, the first time the game is opened. */
  textSpeed: "textSpeed",
  /** Asked right after it, in games that want it. */
  autoSave: "autoSave",
  settings: "settings",
  diceDetails: "diceDetails",
} as const;

export type Screen = (typeof SCREENS)[keyof typeof SCREENS];

/** Whether a list of screens of the game's look has this one. "Where to?" is still the menu: it goes where the menu goes. */
export const listsScreen = (list: readonly string[] | undefined, screen: Screen): boolean =>
  list !== undefined && (list.includes(screen) || (screen === SCREENS.walk && list.includes(SCREENS.menu)));
