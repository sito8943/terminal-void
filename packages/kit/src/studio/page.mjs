// The studio's page, ready to serve.
import { existsSync } from "node:fs";
import { PAGE_DIR, PAGE_SOURCE } from "./constants.mjs";

/** An installed kit has it built. In the engine's repo it is built each time, so it is never an old one. */
export async function readyPage() {
  if (existsSync(PAGE_SOURCE)) {
    const { build } = await import("vite");
    await build({ root: PAGE_SOURCE, logLevel: "warn" });
  }
  return PAGE_DIR;
}
