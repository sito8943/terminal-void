import { DATA_FOLDER, LOOK_FILE, TEXTS_FOLDER } from "@terminal-void/project";
import { tauriFolder } from "./folder";

/** A game has look.json, and data and texts with something in them. */
export async function isGame(root: string): Promise<boolean> {
  const folder = tauriFolder(root);
  const [look, data, texts] = await Promise.all([folder.read(LOOK_FILE), folder.files(DATA_FOLDER), folder.files(TEXTS_FOLDER)]);
  return look !== undefined && data.length > 0 && texts.length > 0;
}
