/** What names the new game. */
export interface GameNames {
  id: string;
  name: string;
}

/** The starter's text of one file → the new game's. `file`: its path, for the error if the starter changed. */
export type Rename = (json: string, names: GameNames, file: string) => string;

export interface CreateOptions {
  /** The new project's folder. */
  target: string;
  id: string;
  /** The name players see; made from the id without it. */
  name?: string;
  /** Install the engine from the packed `.tgz` files in this folder. */
  tarballDir?: string;
}

/** Package name → version range or `file:` address. */
export type Dependencies = Record<string, string>;

export interface PackageManifest {
  name?: string;
  version: string;
  dependencies: Dependencies;
}
