// A game's folder as the studio sees it: reads it, checks it and changes it. No Node: it works on any `GameFolder`.
export { applyEdits, EditError } from "./edits";
export { DATA_FOLDER, extensionOf, LOOK_FILE, nameOf, PICTURE_KINDS, PICTURE_TYPES, PICTURES_FOLDER, PUBLIC_FOLDER, readGameFiles, readStudio, SONG_TYPES, SONGS_FOLDER, STUDIO_FILE, TEXTS_FOLDER } from "./files";
export { isInside, memoryFolder } from "./folder";
export { idOf, newGameFiles, newGameProblems, writeNewGame, type NewGame } from "./newGame";
export { inspectGame, type Inspection, type WhichGame } from "./inspect";
export { readProject, type ProjectOptions } from "./project";
export { textRows } from "./texts";
export { upgradeGame, type Upgraded } from "./upgrade";
export type { BrokenFile, Edit, GameFiles, GameFolder, PictureFiles } from "./types";
