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

/** In comments, where the name is only a mention. */
const mention = (code, { name }) => code.replaceAll(STARTER_NAME, () => name).replaceAll("@terminal-void/game/look", "src/look");

/** The title screen's greeting, without the article the starter has. */
const greeting = (pattern, before, file) => (code, { name }) => replaced(code, pattern, `title: ${JSON.stringify(before + name)}`, file);

/** The starter's files that say its name, with the new game's. The SRD attribution and the story are never touched. */
export const RENAMES = {
  "src/look/app.ts": (code, { id, name }) => {
    const file = "src/look/app.ts";
    let next = replaced(code, /\bid: "[^"]*"/, `id: ${JSON.stringify(id)}`, file);
    next = replaced(next, /\bname: "[^"]*"/, `name: ${JSON.stringify(name)}`, file);
    return replaced(next, /\bshortName: "[^"]*"/, `shortName: ${JSON.stringify(name)}`, file);
  },
  "src/look/texts/en/words.ts": greeting(/\btitle: "Welcome [^"]*"/, "Welcome to ", "src/look/texts/en/words.ts"),
  "src/look/texts/es/words.ts": greeting(/\btitle: "[^"]*Terminal[^"]*"/, "Te damos la bienvenida a ", "src/look/texts/es/words.ts"),
  "src/game.ts": (code) => replaced(code, /\bTERMINAL_VOID\b/g, "MY_GAME", "src/game.ts"),
  "src/look/index.ts": mention,
  "src/look/types.ts": mention,
  "src/constants.ts": mention,
  "src/index.ts": mention,
  "src/types.ts": mention,
  "src/rules.ts": mention,
};
