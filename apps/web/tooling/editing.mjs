// What the studio needs to edit a game: its files as they are written, and what the engine knows about them.
import { brokenFiles, DATA_FOLDER, dataNames, findPictures, LOOK_FILE, readLook, readTable, readText, TEXTS_FOLDER, textLangs } from "../game-choice/index.mjs";

/** `data`: the game's, if it loaded. A file that isn't JSON is left out: the problems name it. */
export async function readForEditing(vite, game, data) {
  const { CAMP_OPTIONS, OPTION_ICONS, wantedTexts } = await vite.ssrLoadModule("@terminal-void/checker");
  const { blanksAt, STORY_KEYS } = await vite.ssrLoadModule("@terminal-void/loader");
  const { ICONS } = await vite.ssrLoadModule("/src/lib/icons/constants.ts");
  const broken = brokenFiles(game.dir).map(({ file }) => file);
  const langs = textLangs(game.dir).filter((lang) => !broken.includes(`${TEXTS_FOLDER}/${lang}.json`));
  const tables = dataNames(game.dir).filter((name) => !broken.includes(`${DATA_FOLDER}/${name}.json`));
  return {
    look: broken.includes(LOOK_FILE) ? undefined : readLook(game.dir),
    texts: Object.fromEntries(langs.map((lang) => [lang, readText(game.dir, lang)])),
    data: Object.fromEntries(tables.map((name) => [name, readTable(game.dir, name)])),
    /** By kind and id, the file of each picture. */
    pictures: findPictures(game.dir),
    wanted: [...(data ? wantedTexts(data) : []), ...STORY_KEYS.map((key) => ["story", key])],
    blanksAt,
    icons: ICONS,
    /** The options whose text players need to read, because it changes. */
    keepText: Object.keys(OPTION_ICONS).filter((id) => OPTION_ICONS[id]),
    campOptions: CAMP_OPTIONS,
  };
}
