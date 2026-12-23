import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const CREATE_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** The starter in the engine's repo, and the copy of it that goes in the packed tool. */
export const STARTER_SOURCE = resolve(CREATE_DIR, "../../games/drowned-bell");
export const PACKED_TEMPLATE = join(CREATE_DIR, "template");

/** What a project takes from the starter. The rest (package.json, tsconfig.json…) is in files/. */
export const STARTER_FOLDERS = ["src", "public"];
/** Only about the engine's repo: it compares the starter with Terminal Void. */
export const REPO_ONLY = ["src/ids.test.ts"];

/** What the starter calls itself. */
export const STARTER_NAME = "The Drowned Bell";

export const ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** The packed engine packages, for `--tarballs`. */
export const ENGINE_PACKAGES = ["engine", "look", "checker", "web", "kit"];

export const USAGE = `Usage: create-terminal-void <my-game> [--name "My Game"] [--tarballs <folder>]

  <my-game>   the folder and id: lowercase letters, numbers and hyphens
  --name      the name players see (made from the id without it)
  --tarballs  install the engine from packed .tgz files, while it isn't published`;
