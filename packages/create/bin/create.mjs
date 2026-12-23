#!/usr/bin/env node
// `create-terminal-void <my-game>`: a new project with a small game to change.
import { run } from "../src/cli.mjs";

process.exitCode = await run(process.argv.slice(2), process.cwd());
