// `pnpm pack-kit <folder>`: the tarballs of everything a game of its own needs.
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

const PACKAGES = ["engine", "look", "loader", "checker", "project", "web", "kit", "create"];

const target = process.argv[2];
if (!target) {
  console.error("Say where: pnpm pack-kit <folder>");
  process.exit(1);
}
const folder = resolve(process.env.INIT_CWD ?? ".", target);
mkdirSync(folder, { recursive: true });
for (const name of PACKAGES) {
  execFileSync("pnpm", ["--filter", `./*/${name}`, "exec", "pnpm", "pack", "--pack-destination", folder], { stdio: "inherit" });
}
