// The rewrite the packages are packed with (scripts/).
import { expect, it } from "vitest";
import { withExtensions } from "../../../scripts/imports.mjs";

it("completes relative imports and leaves the rest", () => {
  const code = 'export * from "./types";\nimport { d } from "../dice";\ntype T = import("..").Game;\nimport x from "@terminal-void/engine";';
  expect(withExtensions(code, (path) => path === "../dice" || path === "..")).toBe(
    'export * from "./types.js";\nimport { d } from "../dice/index.js";\ntype T = import("../index.js").Game;\nimport x from "@terminal-void/engine";',
  );
});
