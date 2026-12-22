/** UI screen ids. Battle is not a screen: it is shown whenever the engine is in the battle phase. */
export const SCREENS = {
  title: "title",
  name: "name",
  class: "class",
  confirmNew: "confirmNew",
  menu: "menu",
  character: "character",
  skills: "skills",
  spells: "spells",
  inventory: "inventory",
  shop: "shop",
  log: "log",
  credits: "credits",
} as const;

export type Screen = (typeof SCREENS)[keyof typeof SCREENS];
