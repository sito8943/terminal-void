// `pnpm play`. pnpm changes the working directory; INIT_CWD is where the command was typed.
import { runTypeScript } from "./run.mjs";

const { playGame } = await runTypeScript(new URL("./tooling/play.ts", import.meta.url));
process.exitCode = await playGame(process.argv.slice(2), { cwd: process.env.INIT_CWD ?? process.cwd() });
