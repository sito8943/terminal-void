// Run in a package's folder before packing it: compiles src/ (without tests) to dist/, as JavaScript and .d.ts that Node
// and any TypeScript setup can read. Inside the repo nothing uses dist/: the packages are used from source.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { withExtensions } from "./imports";

rmSync("dist", { recursive: true, force: true });
execFileSync("tsc", ["-p", "tsconfig.build.json"], { stdio: "inherit" });

for (const name of readdirSync("dist", { recursive: true, encoding: "utf8" })) {
  const file = join("dist", name);
  if (!/\.(js|d\.ts)$/.test(file)) continue;
  const isFolder = (specifier: string) => {
    const target = resolve("src", dirname(name), specifier);
    return existsSync(target) && statSync(target).isDirectory();
  };
  writeFileSync(file, withExtensions(readFileSync(file, "utf8"), isFolder));
}
