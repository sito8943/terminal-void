import type { Tools } from "../types";

/** What the studio needs of the web app's tools. */
export type StudioTools = Pick<Tools, "ICONS" | "nodeFolder" | "startDevServer">;

export interface StudioServerOptions {
  /** The folder of the built page. */
  page: string;
  /** What to show. */
  snapshot: () => unknown;
  /** The file of a picture of the game, if it has it. */
  pictureAt: (address: string) => string | undefined;
  /** The address of the running game. */
  openGame: () => Promise<string>;
  /** Writes the edits, or throws an EditError. */
  edit: (edits: unknown) => Promise<void> | void;
  port: number;
}

export interface StudioServer {
  url: string;
  /** Tells the open pages to ask again. */
  changed: () => void;
  close: () => Promise<void>;
}
