// The desktop studio's own words. The studio is in English only, like its page.
export const WORDS = {
  title: "Terminal Void Studio",
  intro: "Open the folder of a game to change it.",
  recent: "Recent games",
  openOther: "Open a game's folder",
  pick: "The folder of a game",
  opening: "Opening",
  notAGame: (name: string) => `${name} is not a game: it needs look.json and the folders data and texts.`,
  forgotten: (name: string) => `${name} is not a game anymore, so it left the recent games.`,
  failed: (why: string) => `It could not be opened. ${why}`,
  playLater: "Playing inside the desktop studio comes in the next step. For now, run terminal-void studio in the game's folder.",
};
