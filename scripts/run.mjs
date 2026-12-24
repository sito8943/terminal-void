// The scripts are TypeScript; Node can't run them as they are, Vite can.
// `node scripts/run.mjs scripts/<name>.ts <args>`: the script sees its args from process.argv[2] on, as if Node ran it.
import { resolve } from "node:path";
import { runnerImport } from "vite";

const [script] = process.argv.splice(2, 1);
process.argv[1] = resolve(script);
await runnerImport(process.argv[1], { configFile: false, logLevel: "error" });
