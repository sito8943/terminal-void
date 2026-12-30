// `pnpm game-rules [name] [--schema skills|spells]`: how to write skills and spells, for a person or an AI.
import { parseArgs } from "node:util";
import { moveGuide, moveSchema, MOVE_TABLES, type MoveTable } from "@terminal-void/checker";
import { readGameFiles } from "@terminal-void/project";
import { chooseGame } from "../game-choice";
import type { GameChoice } from "../game-choice/index";
import { nodeFolder } from "./folder";

const isTable = (name: string): name is MoveTable => (MOVE_TABLES as readonly string[]).includes(name);

/** The guide, or with `schema`, the JSON schema of that file; with a game, with its ids. */
export async function rulesText(game?: GameChoice, schema?: string): Promise<string> {
  const data = game && (await readGameFiles(nodeFolder(game.dir))).data;
  if (schema === undefined) return moveGuide(data);
  if (!isTable(schema)) throw new Error(`--schema needs one of: ${MOVE_TABLES.join(", ")}`);
  return `${JSON.stringify(moveSchema(schema, data), null, 2)}\n`;
}

/** Prints it. `game`: the one to take the ids from; without it, the name in `argv`, and without a name, no ids. Returns the exit code. */
export async function rulesCommand(argv: string[], game?: GameChoice): Promise<number> {
  const { values, positionals } = parseArgs({ args: argv, options: { schema: { type: "string" } }, allowPositionals: true });
  const [name] = positionals;
  const chosen = game ?? (name !== undefined || process.env.GAME_DIR ? chooseGame(name) : undefined);
  process.stdout.write(await rulesText(chosen, values.schema));
  return 0;
}
