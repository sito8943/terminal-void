// The desktop studio's own words. The studio is in English only, like its page.
export const WORDS = {
  title: "Terminal Void Studio",
  intro: "Open the folder of a game to change it, or create a new one.",
  recent: "Recent games",
  openOther: "Open a game's folder",
  pick: "The folder of a game",
  create: "Create a new game",
  whereTo: (name: string) => `Where ${name} goes`,
  taken: (id: string, parent: string) => `There is already a folder ${id} with files in ${parent}: pick another place, or change the id.`,
  opening: "Opening",
  notAGame: (name: string) => `${name} is not a game: it needs look.json and the folders data and texts. To make a new game, pick an empty folder.`,
  forgotten: (name: string) => `${name} is not a game anymore, so it left the recent games.`,
  failed: (why: string) => `It could not be opened. ${why}`,
  cantPlay: (errors: string[]) => ["The game can't be played until these are fixed (the checker shows them too):", ...errors].join("\n"),
  playTitle: (name: string) => `Playing ${name}`,
  pictures: {
    noKind: (kind: string) => `A game has no pictures of ${kind}.`,
    notId: (id: string) => `${id} is not an id.`,
    notPicture: (type: string, types: readonly string[]) => `${type || "A file without a type"} is not a picture: use ${types.join(", ")}.`,
    tooBig: "The picture is bigger than 10 MB.",
  },
  songs: {
    notSong: (type: string, types: readonly string[]) => `${type || "A file without a type"} is not a song: use ${types.join(", ")}.`,
    tooBig: "The song is bigger than 20 MB.",
  },
};
