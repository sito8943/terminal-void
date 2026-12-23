import type { GameWords } from "@terminal-void/look";

export const words: GameWords = {
  ui: {
    titles: { title: "The Drowned Bell" },
    settings: {
      firstSpeed: {
        title: "How fast should the tale be told?",
        sample: (speed) => `The bell tolls under the water, and the drowned lift their heads. (${speed})`,
      },
      kinds: { check: "Sneaking, salvage" },
    },
    update: {
      story: ["While you were diving, the tide turned.", "The new version is already on your device."],
      steps: (hero) => [...(hero ? [`Writing ${hero} on the harbor board... done`] : []), "Hauling in the lines... done", "Trimming the lamps... done", "Waiting for the tide..."],
    },
    terminal: { goodbye: "Your game is kept. The bell will wait." },
    lines: {
      nameStory: ["Someone must go down to the bell...", "What is your name?"],
      classStory: ["Two kinds of people dare the water...", "Choose who you are"],
      bossNear: "The bell is very close: the steps tremble with each stroke. Get ready before you go down.",
      reactionsDetail: "Lantern Ward goes up by itself when it stops a hit, for 2 MP",
    },
  },
  feedback: {
    updated: () => "The tide has turned. You are on the new version.",
  },
};
