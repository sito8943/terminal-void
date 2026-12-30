// The studio's page on a game's folder, in the desktop app: no server, the reading and editing run here.
import { onWorkspaceChange, unwatchWorkspace, watchWorkspace } from "@sito/plugin-workspace";
import { WebviewWindow } from "@tauri-apps/api/webviewWindow";
import { openUrl } from "@tauri-apps/plugin-opener";
import { applyEdits, EditError, readProject, readStudio, STUDIO_FILE, type GameFolder } from "@terminal-void/project";
import { ICONS } from "@terminal-void/web/icons";
import type { ReadProject, Result, StudioBackend } from "@/shared/lib";
import { asError, tauriFolder } from "./folder";
import { allowGameFiles } from "./game";
import { tauriPictures } from "./pictures";
import { folderName } from "./names";
import { keepOpen } from "./recent";
import { WORDS } from "./words";

/** What a game is made of: a change anywhere else doesn't read it again. */
const PARTS = ["look.json", "data", "texts", "pictures", "songs", "public", STUDIO_FILE];
const SETTLE_MS = 200;


/** Where the maker put the rooms and the screens. A file that can't be read only loses that, and saving says what is wrong with it. */
async function studioOf(folder: GameFolder) {
  try {
    return await readStudio(folder);
  } catch (error) {
    console.warn(`${STUDIO_FILE} could not be read: the rooms and screens go back to their default places.`, error);
    return undefined;
  }
}

/** Calls back once the changes inside the game's parts settle. Returns how to stop. */
function watchGame(root: string, listener: () => void) {
  let settle: ReturnType<typeof setTimeout> | undefined;
  const isPart = (path: string) => PARTS.includes(path.slice(root.length + 1).split(/[\\/]/)[0] ?? "");
  const stopping = (async () => {
    const unlisten = await onWorkspaceChange(({ root: watched, paths }) => {
      if (watched !== root || !paths.some(isPart)) return;
      clearTimeout(settle);
      settle = setTimeout(listener, SETTLE_MS);
    });
    await watchWorkspace(root);
    return unlisten;
  })();
  stopping.catch((error: unknown) => console.warn("The game's folder can't be watched: changes made elsewhere show after a reload.", error));
  return () => {
    clearTimeout(settle);
    void stopping.then((unlisten) => {
      unlisten();
      return unwatchWorkspace(root);
    });
  };
}

const PLAY_WINDOW = "play";

/** The game in its own window, made again each time so it plays what the files say now. */
async function openPlay(root: string) {
  await (await WebviewWindow.getByLabel(PLAY_WINDOW))?.destroy();
  const name = folderName(root);
  const window = new WebviewWindow(PLAY_WINDOW, { url: `play.html?root=${encodeURIComponent(root)}`, title: WORDS.playTitle(name), width: 480, height: 860, minWidth: 360, minHeight: 560 });
  await new Promise<void>((done, failed) => {
    void window.once("tauri://created", () => done());
    void window.once("tauri://error", (event) => failed(asError(event.payload)));
  });
  return undefined;
}

/** `root`: a game's folder, as the dialog gave it. */
export async function tauriBackend(root: string): Promise<StudioBackend> {
  await allowGameFiles(root);
  const folder = tauriFolder(root);
  const pictures = tauriPictures(root);
  return {
    readProject: async () => {
      const { project } = await readProject(folder, {
        id: folderName(root),
        // Any folder: a game's id need not be its folder's name.
        external: true,
        icons: ICONS,
        studio: await studioOf(folder),
        pictureUrl: pictures.urlOf,
      });
      // What the Node server sends as JSON, with the same shape.
      return project as unknown as ReadProject;
    },
    applyEdits: async ({ edits }): Promise<Result> => {
      try {
        await applyEdits(folder, edits);
        return { ok: true };
      } catch (error) {
        if (error instanceof EditError) return { ok: false, conflict: error.status === 409, error: error.message, now: error.more.now };
        return { ok: false, conflict: false, error: asError(error).message };
      }
    },
    play: () => openPlay(root),
    playsInTab: false,
    onFilesChanged: (listener) => watchGame(root, listener),
    setPicture: pictures.setPicture,
    setSong: pictures.setSong,
    // The window starts again, at the start: the recent games and the folder dialog.
    leave: () => {
      keepOpen(undefined);
      window.history.replaceState(null, "", "/");
      window.location.reload();
    },
    // A webview opens nothing by itself: the system's browser does.
    openLink: (url: string) => void openUrl(url),
  };
}
