import { ID_PATTERN, STARTER_NAME } from "./constants.mjs";

export function checkId(id) {
  if (!ID_PATTERN.test(id)) throw new Error(`"${id}" can't be the id of a game: use lowercase letters, numbers and hyphens, like "glass-hill".`);
  return id;
}

/** "glass-hill" → "Glass Hill". */
export const nameFromId = (id) => id.split("-").map((word) => word[0].toUpperCase() + word.slice(1)).join(" ");

/** It goes inside strings of the game's code. */
export function checkName(name) {
  const trimmed = name.trim();
  if (!trimmed || /["\\`$\r\n]/.test(trimmed)) throw new Error('The name needs some text, without " \\ ` or $.');
  return trimmed;
}

const replaced = (code, pattern, value, file) => {
  if (!pattern.test(code)) throw new Error(`The starter's ${file} has changed: ${pattern} is not there`);
  return code.replace(pattern, () => value);
};

/** The starter's files that say its name, with the new game's. The SRD attribution is never touched. */
export const RENAMES = {
  "src/look/app.ts": (code, { id, name }) => {
    const file = "src/look/app.ts";
    let next = replaced(code, /\bid: "[^"]*"/, `id: ${JSON.stringify(id)}`, file);
    next = replaced(next, /\bname: "[^"]*"/, `name: ${JSON.stringify(name)}`, file);
    return replaced(next, /\bshortName: "[^"]*"/, `shortName: ${JSON.stringify(name)}`, file);
  },
  "src/look/credits.ts": (code, { name }) =>
    replaced(code, /export const GAME_CREDITS = "[^"]*";/, `export const GAME_CREDITS = ${JSON.stringify(name)};`, "src/look/credits.ts"),
  "src/look/index.ts": (code, { name }) => code.replaceAll(STARTER_NAME, () => name).replaceAll("@drowned-bell/game/look", "src/look"),
  "src/look/texts/en/words.ts": (code, { name }) => code.replaceAll(STARTER_NAME, () => name),
  "src/look/types.ts": (code, { name }) => code.replaceAll(STARTER_NAME, () => name),
  "src/constants.ts": (code, { name }) => code.replaceAll(STARTER_NAME, () => name),
  "src/index.ts": (code, { name }) => code.replaceAll(STARTER_NAME, () => name),
  "src/types.ts": (code, { name }) => code.replaceAll(STARTER_NAME, () => name),
  "src/rules.ts": (code, { name }) => code.replaceAll(STARTER_NAME, () => name),
};
