/** What the kit gets from the web app's tools. */
export type Tools = typeof import("@terminal-void/web/tooling");

/** The game the kit works on: its folder and what it is made of. */
export type Game = ReturnType<Tools["chooseGame"]>;

/** A command of the `terminal-void` tool. Returns the exit code. */
export type Command = (argv: string[], tools: Tools, dir: string) => number | Promise<number>;

/** What `dev` and `studio` can be given. */
export type ServerOption = keyof ServerOptions;

export interface ServerOptions {
  port?: number;
  host?: boolean;
  open?: boolean;
}
