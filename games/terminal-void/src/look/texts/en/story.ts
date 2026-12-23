import type { StoryTexts } from "@terminal-void/look";

export const story: StoryTexts = {
  "game.waiting": () => "The terminal void has been waiting for you.",
  "explore.surprise.1": () => "Something leaps at you from the dark!",
  "explore.battle.1": () => "A shadow moves between the lines of code...",
  "explore.battle.2": () => "Something hostile is ahead. It hasn't noticed you yet.",
  "explore.treasure.1": () => "Your foot hits something hard in the void...",
  "explore.treasure.2": () => "It's a hidden treasure chest!",
  "explore.nothing.1": () => "You walk into the terminal void...",
  "explore.nothing.2": () => "The air smells like burnt circuits.",
  "explore.nothing.3": () => "Nothing happens. For now.",
  "boss.intro.1": () => "The last door closes behind you. On the throne, a crowned corpse opens its eyes.",
  "boss.intro.2": () => "\"Every process ends here. Yours too.\"",
  "boss.appears": ({ enemy }) => `The ${enemy} rises!`,
  "boss.loot": ({ weapon }) => `Something shines on the empty throne: ${weapon}! It's in your bag; equip it from the inventory.`,
  "boss.ending.1": () => "The crown falls and rolls down the steps. For the first time, the Kernel Abyss is silent.",
  "boss.ending.2": () => "One by one, the trapped processes let go. Lights turn on, room after room, all the way back to the edge of the void.",
  "boss.ending.3": ({ hero }) => `On an old terminal, a single line appears: "process wight terminated by ${hero}".`,
  "boss.title": () => "From now on you are known as Wight slayer.",
  "boss.after": () => "The cursor keeps blinking. The void is still out there, and you can keep exploring it.",
  "camp.made": () => "You set up camp. The fire crackles in the void.",
};
