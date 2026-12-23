#!/usr/bin/env node
// Runs the engine's tools for the game in the current folder.
import { run } from "../src/cli.mjs";

process.exitCode = await run(process.argv.slice(2), process.cwd());
