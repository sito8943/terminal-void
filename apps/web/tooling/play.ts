// Terminal version of the game: same engine, screens and texts as the web. See "Play in the terminal" in the README.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { chooseGame } from "../game-choice/index";
import { loaderServer } from "./vite";

/** `argv`: what follows the command. `cwd`: where it was typed, for `--file`. Returns the exit code. */
export async function playGame(argv: string[], { cwd = process.cwd() }: { cwd?: string } = {}): Promise<number> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { new: { type: "boolean" }, seed: { type: "string" }, lang: { type: "string" }, file: { type: "string" } },
  });
  let game;
  try {
    game = chooseGame();
  } catch (error) {
    console.error((error as Error).message);
    return 1;
  }
  const file = values.file ? resolve(cwd, values.file) : game.playFile;

  const vite = await loaderServer(game);
  try {
    const { newPlay, otherGame, parsePlay, play } = await vite.ssrLoadModule("/src/cli/index.ts");
    const { DEFAULT_LANG, LANGS } = await vite.ssrLoadModule("/src/lang/index.ts");
    if (values.lang && !LANGS.includes(values.lang)) throw new Error(`Unknown language. Use: ${LANGS.join(", ")}`);
    if (values.seed && !Number.isInteger(Number(values.seed))) throw new Error("--seed needs a whole number");

    const read = () => {
      try {
        return readFileSync(file, "utf8");
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw error;
      }
    };
    const kept = values.new ? null : read();
    let state = kept === null ? newPlay(Number(values.seed ?? Math.floor(Math.random() * 2 ** 32)), values.lang ?? DEFAULT_LANG) : parsePlay(kept);
    if (!state) throw new Error(`${file} is not a kept game. Start again with --new`);
    const other = otherGame(state);
    if (other) throw new Error(`${file} was kept by the game "${other}". Play it with GAME=${other}, or start again with --new`);
    if (values.lang) state = { ...state, lang: values.lang };

    const run = (commands: string[]): boolean => {
      const result = play(state, commands);
      state = result.state;
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, JSON.stringify(state));
      console.log(result.output);
      return result.exit;
    };
    run(positionals);
    if (positionals.length === 0 && process.stdin.isTTY) {
      const input = createInterface({ input: process.stdin, output: process.stdout, prompt: "\n> " });
      input.prompt();
      for await (const line of input) {
        if (run([line])) break;
        input.prompt();
      }
      // Otherwise the open keyboard input keeps the program running.
      input.close();
      process.stdin.destroy();
    }
    return 0;
  } catch (error) {
    console.error((error as Error).message);
    return 1;
  } finally {
    await vite.close();
  }
}
