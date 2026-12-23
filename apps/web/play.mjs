// `pnpm play`. pnpm changes the working directory; INIT_CWD is where the command was typed.
import { playGame } from "./tooling/play.mjs";

process.exitCode = await playGame(process.argv.slice(2), { cwd: process.env.INIT_CWD ?? process.cwd() });
