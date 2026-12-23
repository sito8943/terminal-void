import { parseArgs } from "node:util";

/** The options of `dev` and `studio`. Throws for one it doesn't know, or a port that isn't one. */
export function serverOptions(argv, allowed = ["port"]) {
  const known = { port: { type: "string" }, host: { type: "boolean" }, open: { type: "boolean" } };
  const { values } = parseArgs({ args: argv, options: Object.fromEntries(allowed.map((name) => [name, known[name]])) });
  if (values.port === undefined) return values;
  const port = Number(values.port);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("--port needs a number from 1 to 65535");
  return { ...values, port };
}
