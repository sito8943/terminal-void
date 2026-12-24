import { convertFileSrc, invoke } from "@tauri-apps/api/core";
import { DATA_FOLDER, LOOK_FILE, PUBLIC_FOLDER, TEXTS_FOLDER } from "@terminal-void/project";
import { tauriFolder } from "./folder";

/** What the start screen shows of a game: its name, and the address of its icon if it has one. */
export interface GameCard {
  name: string;
  icon?: string;
}

/** The window may show this game's pictures and the files of its public/, and no other file. */
export const allowGameFiles = (root: string): Promise<void> => invoke("allow_game_files", { root });

/** A game has look.json, and data and texts with something in them. */
export async function isGame(root: string): Promise<boolean> {
  const folder = tauriFolder(root);
  const [look, data, texts] = await Promise.all([folder.read(LOOK_FILE), folder.files(DATA_FOLDER), folder.files(TEXTS_FOLDER)]);
  return look !== undefined && data.length > 0 && texts.length > 0;
}

const textAt = (value: unknown, ...path: string[]) => {
  const found = path.reduce<unknown>((inner, key) => (typeof inner === "object" && inner !== null ? (inner as Record<string, unknown>)[key] : undefined), value);
  return typeof found === "string" && found !== "" ? found : undefined;
};

/** From look.json: its name and its page's icon (`icons.page.src`, in public/). `undefined` if it can't be read. */
export async function cardOf(root: string): Promise<GameCard | undefined> {
  try {
    const text = await tauriFolder(root).read(LOOK_FILE);
    if (text === undefined) return undefined;
    const look: unknown = JSON.parse(text);
    const name = textAt(look, "name");
    if (!name) return undefined;
    const icon = textAt(look, "icons", "page", "src");
    if (!icon) return { name };
    await allowGameFiles(root);
    return { name, icon: convertFileSrc(`${root}/${PUBLIC_FOLDER}/${icon.replace(/^\.?\/+/, "")}`) };
  } catch {
    // Not a game anymore, or not readable: the card shows the folder's name, and opening it says what is wrong.
    return undefined;
  }
}
