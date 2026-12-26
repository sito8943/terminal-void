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
  character: "character",
  skills: "skills",
  spells: "spells",
  inventory: "inventory",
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
