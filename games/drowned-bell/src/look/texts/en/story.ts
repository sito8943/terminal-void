import type { StoryTexts } from "@terminal-void/look";

export const story: StoryTexts = {
  "game.waiting": () => "The tide is high, and the bell is ringing.",
  "explore.surprise.1": () => "The water boils around your legs!",
  "explore.battle.1": () => "A shape drifts between the sunken houses...",
  "explore.battle.2": () => "It is not friendly, and it has not seen you yet.",
  "explore.treasure.1": () => "Something glints in the silt...",
  "explore.treasure.2": () => "A purse, lost on the night of the flood!",
  "explore.nothing.1": () => "You wade on through the drowned village...",
  "explore.nothing.2": () => "Far below, the bell rings once.",
  "explore.nothing.3": () => "Only the current moves.",
  "boss.intro.1": () => "The bell stops. A tall figure lets go of the rope and turns.",
  "boss.intro.2": () => "\"No one leaves before the last stroke.\"",
  "boss.appears": ({ enemy }) => `The ${enemy} comes for you!`,
  "boss.loot": ({ weapon }) => `Under the silent bell lies the ${weapon}! It's in your bag; equip it from the inventory.`,
  "boss.ending.1": () => "The rope slips from dead fingers. For the first time in a hundred nights, the sea floor is quiet.",
  "boss.ending.2": () => "The drowned lie down where they stand, and the tide begins to pull back from the roofs.",
  "boss.ending.3": ({ hero }) => `Up on the quay, someone chalks a name on the harbor board: ${hero}.`,
  "boss.title": () => "From now on you are known as Silencer of the Bell.",
  "boss.after": () => "The water is still deep, and you can keep exploring it.",
  "camp.made": () => "You light your lamp in a pocket of air and rest against the stones.",
};
