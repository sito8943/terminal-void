// The play window: reads the game the studio has open, then starts the web app on it. `?root=` is the game's folder.
import { convertFileSrc } from "@tauri-apps/api/core";
import type { GameLook } from "@terminal-void/look";
import { gameFrom, lookFrom } from "@terminal-void/loader";
import { inspectGame, PUBLIC_FOLDER, readGameFiles } from "@terminal-void/project";
import { themeCss } from "@terminal-void/web/theme";
import { asError, tauriFolder } from "../shared/lib/folder";
import { allowGameFiles } from "../shared/lib/game";
import { folderName } from "../shared/lib/names";
import { WORDS } from "../shared/lib/words";
import { choose } from "./chosen";

const element = document.getElementById("root");
if (!element) throw new Error("play.html has no #root");
const root = element;

/** Shown in place of the game, as plain text. */
function fail(message: string) {
  root.textContent = message;
  root.style.cssText = "padding:1rem;white-space:pre-wrap;font-family:ui-monospace,monospace";
}

/** Where a file of the game is, for the window. `file`: from the game's folder. */
const fileOf = (folder: string) => (file: string) => convertFileSrc(`${folder}/${file.replace(/^\.?\/+/, "")}`);

async function play(folder: string) {
  await allowGameFiles(folder);
  const files = await readGameFiles(tauriFolder(folder));
  // Only what stops it from loading: the studio's checker tells the rest, and the game may still be played meanwhile.
  const found = inspectGame(files, { id: folderName(folder), external: true });
  if (!found.data || !found.look) return fail(WORDS.cantPlay(found.problems.filter(({ level }) => level === "error").map(({ where, message }) => `${where}: ${message}`)));
  const address = fileOf(folder);
  const pictures = Object.fromEntries(Object.entries(files.pictures).map(([kind, byId]) => [kind, Object.fromEntries(Object.entries(byId).map(([id, file]) => [id, address(file)]))]));
  const songs = Object.fromEntries(Object.entries(files.songs).map(([id, file]) => [id, address(file)]));
  const look: GameLook = lookFrom(files.look, files.texts, pictures as Parameters<typeof lookFrom>[2], files.data, songs);
  choose(gameFrom(files.data), look);

  const style = document.createElement("style");
  style.textContent = themeCss(look as unknown as Parameters<typeof themeCss>[0], (file) => address(`${PUBLIC_FOLDER}/${file}`));
  document.head.append(style);
  document.title = look.name;
  // Only now: the app reads the game once, as it loads.
  const { mountGame } = await import("virtual:web-app");
  mountGame(root);
}

const folder = new URLSearchParams(location.search).get("root");
if (folder) play(folder).catch((error: unknown) => fail(WORDS.failed(asError(error).message)));
else fail(WORDS.cantPlay(["No game was given to play."]));
