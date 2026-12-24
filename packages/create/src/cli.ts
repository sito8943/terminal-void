import { join, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { USAGE } from "./constants";
import { createGame } from "./create";

async function askId() {
  const input = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await input.question("Id of your game (lowercase letters, numbers, hyphens): ")).trim();
  } finally {
    input.close();
  }
}

/** Returns the exit code. */
export async function run(argv: string[], cwd: string): Promise<number> {
  try {
    const { values, positionals } = parseArgs({
      args: argv,
      allowPositionals: true,
      options: { name: { type: "string" }, tarballs: { type: "string" }, help: { type: "boolean" } },
    });
    if (values.help) {
      console.log(USAGE);
      return 0;
    }
    const id = positionals[0] ?? (process.stdin.isTTY ? await askId() : "");
    if (!id) throw new Error(USAGE);
    const tarballDir = values.tarballs ? resolve(cwd, values.tarballs) : undefined;
    createGame({ target: join(cwd, id), id, name: values.name, tarballDir });
    console.log(`\nCreated ${id}. Next:\n\n  cd ${id}\n  pnpm install\n  pnpm dev\n`);
    return 0;
  } catch (error) {
    console.error((error as Error).message);
    return 1;
  }
}
