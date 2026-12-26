// Turns the files of a game (plain JSON) into what the engine and the app take. Pure functions: no files, no console. They never
// throw: what is missing stays missing, and the checker says it.

export { gameFrom } from "./game";
export { lookFrom, type PictureFiles } from "./look";
export { blankValuesAt, blanksAt, STORY_KEYS, wrongBlanks, type WrongBlank } from "./texts";
