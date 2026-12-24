#!/usr/bin/env node
// Runs the engine's tools for the game in the current folder. The tools are TypeScript: the web app's Vite loads them.
import { runTypeScript } from "@terminal-void/web/run";

const { run } = await runTypeScript(new URL("../src/cli.ts", import.meta.url));
process.exitCode = await run(process.argv.slice(2), process.cwd());
