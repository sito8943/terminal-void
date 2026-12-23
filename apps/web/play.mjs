// Terminal version of the game: same engine, screens and texts as the web. See "Play in the terminal" in the README.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { createServer } from "vite";
import { chooseGame } from "./game-choice/index.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { new: { type: "boolean" }, seed: { type: "string" }, lang: { type: "string" }, file: { type: "string" } },
});
let game;
try {
  game = chooseGame();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
// pnpm changes the working directory; INIT_CWD is where the command was typed. Each other game keeps its own.
const keptName = game.isDefault ? "game" : game.id;
const file = values.file ? resolve(process.env.INIT_CWD ?? ".", values.file) : resolve(here, `.play/${keptName}.json`);

const vite = await createServer({
  root: here, configFile: false, logLevel: "error", appType: "custom", resolve: { alias: game.alias },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true },
});
try {
  const { newPlay, otherGame, parsePlay, play } = await vite.ssrLoadModule("/src/cli/index.ts");
  const { DEFAULT_LANG, LANGS } = await vite.ssrLoadModule("/src/lang/index.ts");
  if (values.lang && !LANGS.includes(values.lang)) throw new Error(`Unknown language. Use: ${LANGS.join(", ")}`);
  if (values.seed && !Number.isInteger(Number(values.seed))) throw new Error("--seed needs a whole number");

  const read = () => {
    try {
      return readFileSync(file, "utf8");
    } catch (error) {
      if (error.code === "ENOENT") return null;
      throw error;
    }
  };
  const kept = values.new ? null : read();
  let state = kept === null ? newPlay(Number(values.seed ?? Math.floor(Math.random() * 2 ** 32)), values.lang ?? DEFAULT_LANG) : parsePlay(kept);
  if (!state) throw new Error(`${file} is not a kept game. Start again with --new`);
  const other = otherGame(state);
  if (other) throw new Error(`${file} was kept by the game "${other}". Play it with GAME=${other}, or start again with --new`);
  if (values.lang) state = { ...state, lang: values.lang };

  const run = (commands) => {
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
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await vite.close();
}
