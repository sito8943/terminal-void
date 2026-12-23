// What the studio needs to edit a game: its files as they are written, and what the engine knows about them.
import { brokenFiles, LOOK_FILE, readLook, readText, TEXTS_FOLDER, textLangs } from "../game-choice/index.mjs";

/** `data`: the game's, if it loaded. A file that isn't JSON is left out: the problems name it. */
export async function readForEditing(vite, game, data) {
  const { CAMP_OPTIONS, OPTION_ICONS, wantedTexts } = await vite.ssrLoadModule("@terminal-void/checker");
  const { blanksAt, STORY_KEYS } = await vite.ssrLoadModule("@terminal-void/loader");
  const { ICONS } = await vite.ssrLoadModule("/src/lib/icons/constants.ts");
  const broken = brokenFiles(game.dir).map(({ file }) => file);
  const langs = textLangs(game.dir).filter((lang) => !broken.includes(`${TEXTS_FOLDER}/${lang}.json`));
  return {
    look: broken.includes(LOOK_FILE) ? undefined : readLook(game.dir),
    texts: Object.fromEntries(langs.map((lang) => [lang, readText(game.dir, lang)])),
    wanted: [...(data ? wantedTexts(data) : []), ...STORY_KEYS.map((key) => ["story", key])],
    blanksAt,
    icons: ICONS,
    /** The options whose text players need to read, because it changes. */
    keepText: Object.keys(OPTION_ICONS).filter((id) => OPTION_ICONS[id]),
    campOptions: CAMP_OPTIONS,
  };
}
