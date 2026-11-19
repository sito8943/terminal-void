import { describe, expect, it } from "vitest";
import { HISTORY_LIMIT } from "./constants";
import { appendHistory, echo } from "./utils";

describe("appendHistory", () => {
  it("gives increasing ids that survive trimming", () => {
    let h = appendHistory([], [echo("a"), echo("b")]);
    expect(h.map((l) => l.id)).toEqual([0, 1]);
    for (let i = 0; i < HISTORY_LIMIT; i++) h = appendHistory(h, [echo(String(i))]);
    expect(h).toHaveLength(HISTORY_LIMIT);
    expect(h.at(-1)?.id).toBe(HISTORY_LIMIT + 1);
  });
});
