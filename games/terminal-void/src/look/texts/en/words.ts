import type { GameWords } from "@terminal-void/look";

export const words: GameWords = {
  ui: {
    titles: { title: "Welcome to the Terminal Void" },
    settings: {
      firstSpeed: {
        title: "How fast should the void speak?",
        sample: (speed) => `A cursor blinks in the dark. Something types back, letter by letter. (${speed})`,
      },
      kinds: { check: "Sneak, chests" },
    },
    update: {
      story: ["While you were playing, someone rebuilt the void.", "The new version is already on your device."],
      steps: (hero) => [...(hero ? [`Saving ${hero}... OK`] : []), "Stopping old processes... OK", "Waking up the daemons... OK", "Rebooting the void..."],
    },
    terminal: { goodbye: "Your game is kept. See you in the void." },
    lines: {
      nameStory: ["A new hero enters the terminal void...", "What is your name?"],
      raceStory: ["The void remembers every bloodline...", "Choose where you come from"],
      classStory: ["Every hero walks a different path...", "Choose wisely. Your class shapes your journey"],
      bossNear: "A cold voice whispers behind the next door. Something powerful waits there: get ready before you go in.",
      reactionsDetail: "Shield goes up by itself when it stops a hit, for 2 MP",
    },
  },
  feedback: {
    updated: () => "The void has been rebuilt. You are on the new version.",
  },
};
