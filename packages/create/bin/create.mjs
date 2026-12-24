#!/usr/bin/env node
// `create-terminal-void <my-game>`: a new project with a small game to change.
// Installed on its own, with no Vite: it runs the JavaScript that prepack compiled from src/ into dist/.
import { run } from "../dist/cli.js";

process.exitCode = await run(process.argv.slice(2), process.cwd());
