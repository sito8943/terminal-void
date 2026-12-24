import { describe, expect, it } from "vitest";
import { readGameFiles } from "./files";
import { memoryFolder } from "./folder";
import { inspectGame } from "./inspect";
import { idOf, newGameFiles, newGameProblems } from "./newGame";

describe("a new game", () => {
  it("plays with nothing wrong in it", async () => {
    const files = await readGameFiles(memoryFolder(newGameFiles({ id: "glass-hill", name: "Glass Hill" })));
    const { data, look, problems } = inspectGame(files, { id: "glass-hill", external: true });
    expect(problems).toEqual([]);
    expect(look?.name).toBe("Glass Hill");
    expect(Object.keys(data?.enemies ?? {})).toEqual(["rat"]);
  });

  it("keeps any name as it is written", async () => {
    const files = await readGameFiles(memoryFolder(newGameFiles({ id: "x", name: ' "Quoted" \\ hill ' })));
    expect(files.look).toMatchObject({ name: '"Quoted" \\ hill' });
  });

  it("says what is wrong with its id and name, and suggests an id", () => {
    expect(newGameProblems({ id: "glass-hill", name: "Glass Hill" })).toEqual({});
    expect(Object.keys(newGameProblems({ id: "Glass Hill", name: " " }))).toEqual(["id", "name"]);
    expect(idOf("  Él Café, Glass Hill! ")).toBe("el-cafe-glass-hill");
  });
});
