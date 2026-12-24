// Writes a new project. Returns its folder.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { CREATE_DIR, ENGINE_PACKAGES } from "./constants";
import { checkId, checkName, nameFromId, RENAMES } from "./naming";
import { copyStarter, templateDir } from "./template";
import type { CreateOptions, Dependencies, PackageManifest } from "./types";

const own = (): PackageManifest => JSON.parse(readFileSync(join(CREATE_DIR, "package.json"), "utf8"));

/** Package name → `file:` address of its tarball in `dir`. */
function tarballs(dir: string, scope: string, version: string): Dependencies {
  return Object.fromEntries(
    ENGINE_PACKAGES.map((short) => {
      const file = resolve(dir, `${scope.slice(1)}-${short}-${version}.tgz`);
      if (!existsSync(file)) throw new Error(`There is no ${file}. Pack the engine first.`);
      return [`${scope}/${short}`, `file:${file}`];
    }),
  );
}

/**
 * The project's package.json: the engine's packages in the version of this tool. With tarballs, all of them are listed,
 * also the ones only another one asks for: without a registry, that is where npm finds them.
 */
function packageJson(id: string, tarballDir: string | undefined) {
  const { name: createName = "", version } = own();
  const scope = createName.split("/")[0] ?? "";
  const base: PackageManifest = JSON.parse(readFileSync(join(CREATE_DIR, "files/package.json"), "utf8"));
  const files: Dependencies = tarballDir ? tarballs(tarballDir, scope, version) : {};
  const versions = (deps: Dependencies): Dependencies =>
    Object.fromEntries(Object.entries(deps).map(([name, range]) => [name, name.startsWith(`${scope}/`) ? (files[name] ?? version) : range]));
  const dependencies = versions(base.dependencies);
  const rest = Object.fromEntries(Object.entries(files).filter(([name]) => !(name in dependencies)));
  return {
    manifest: { name: id, ...base, dependencies, ...(Object.keys(rest).length > 0 && { devDependencies: rest }) },
    overrides: files,
  };
}

/** pnpm's settings, `overrides` for the tarballs. It reads them from this file (version 11 and later only from it). */
function pnpmSettings(overrides: Dependencies): string {
  const lines = [
    "# esbuild downloads its program when it is installed. The first is how pnpm 10 allows it, the second how later ones do.",
    "onlyBuiltDependencies:",
    "  - esbuild",
    "allowBuilds:",
    "  esbuild: true",
    ...(Object.keys(overrides).length > 0 ? ["overrides:", ...Object.entries(overrides).map(([name, range]) => `  ${JSON.stringify(name)}: ${JSON.stringify(range)}`)] : []),
  ];
  return `${lines.join("\n")}\n`;
}

export function createGame({ target, id, name, tarballDir }: CreateOptions): string {
  checkId(id);
  const title = checkName(name ?? nameFromId(id));
  const dir = resolve(target);
  if (existsSync(dir) && (!statSync(dir).isDirectory() || readdirSync(dir).length > 0)) {
    throw new Error(`${dir} is not an empty folder. Choose another name.`);
  }
  // Made first, so a missing tarball leaves nothing behind.
  const { manifest, overrides } = packageJson(id, tarballDir);

  copyStarter(templateDir(), dir);
  for (const [file, rename] of Object.entries(RENAMES)) {
    const path = join(dir, file);
    writeFileSync(path, rename(readFileSync(path, "utf8"), { id, name: title }, file));
  }
  const fill = (file: string) => readFileSync(join(CREATE_DIR, "files", file), "utf8").replaceAll("{{name}}", () => title);
  writeFileSync(join(dir, "package.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  writeFileSync(join(dir, "README.md"), fill("README.md"));
  writeFileSync(join(dir, "pnpm-workspace.yaml"), pnpmSettings(overrides));
  // Named without its dot in files/: npm leaves .gitignore files out of packages.
  writeFileSync(join(dir, ".gitignore"), fill("gitignore"));
  return dir;
}
