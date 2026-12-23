/** UI screen ids. Battles and encounters are not screens: they are shown whenever the engine is in that phase. */
export const SCREENS = {
  title: "title",
  name: "name",
  /** Only in games with races. */
  race: "race",
  class: "class",
  confirmNew: "confirmNew",
  menu: "menu",
  character: "character",
  skills: "skills",
  spells: "spells",
  inventory: "inventory",
  shop: "shop",
  /** Right after buying a weapon: equip it or not. */
  bought: "bought",
  log: "log",
  credits: "credits",
  help: "help",
  /** Asked once, the first time the game is opened. */
  textSpeed: "textSpeed",
  settings: "settings",
  diceDetails: "diceDetails",
} as const;

export type Screen = (typeof SCREENS)[keyof typeof SCREENS];
