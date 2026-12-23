// What is wrong in a game's data and look. Used by `check-game` and by the studio.
import { existsSync } from "node:fs";
import { join } from "node:path";

/** A file of the game, or the problem that stops it from loading. */
async function load(vite, file, name) {
  try {
    const module = await vite.ssrLoadModule(file);
    if (module[name]) return { value: module[name] };
    return { problem: { level: "error", where: file, message: `It doesn't export "${name}". Add it.` } };
  } catch (error) {
    return { problem: { level: "error", where: file, message: `It could not be loaded: ${error.message}` } };
  }
}

/** The game's data and look (missing if they don't load), with their problems. */
export async function inspectGame(vite, game) {
  const { checkFiles, checkGame, checkLook } = await vite.ssrLoadModule("@terminal-void/checker");
  const data = await load(vite, game.entry, "GAME");
  const look = await load(vite, game.look, "LOOK");
  const problems = [data.problem, look.problem].filter(Boolean);
  if (data.value) problems.push(...checkGame(data.value));
  if (data.value && look.value) problems.push(...checkLook(data.value, look.value));
  // A game copied inside games/ that keeps the old id would share its saves; `GAME=` and the messages about kept games use
  // the folder. A project of its own can be in a folder with any name.
  if (!game.external && look.value && look.value.id !== game.id) {
    problems.push({ level: "error", where: "look.id", message: `It is "${look.value.id}" and the folder is "${game.id}". Use the folder's name, so games don't share their saves.` });
  }
  if (look.value) problems.push(...checkFiles(look.value, (file) => existsSync(join(game.publicDir, file))));
  return { data: data.value, look: look.value, problems };
}
