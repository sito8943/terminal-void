import { parseArgs } from "node:util";
import type { ServerOption, ServerOptions } from "./types";

/** The options of `dev` and `studio`. Throws for one it doesn't know, or a port that isn't one. */
export function serverOptions(argv: string[], allowed: ServerOption[] = ["port"]): ServerOptions {
  const known = { port: { type: "string" }, host: { type: "boolean" }, open: { type: "boolean" } } as const;
  const { values } = parseArgs({ args: argv, options: Object.fromEntries(allowed.map((name) => [name, known[name]])) });
  // parseArgs checked the types against `known`.
  const { port: given, ...rest } = values as { port?: string; host?: boolean; open?: boolean };
  if (given === undefined) return rest;
  const port = Number(given);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("--port needs a number from 1 to 65535");
  return { ...rest, port };
}
