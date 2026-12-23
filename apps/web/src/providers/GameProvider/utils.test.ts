import { describe, expect, it } from "vitest";
import { echo } from "../../lib/session";
import { HISTORY_LIMIT } from "./constants";
import { appendHistory, loadFeedback } from "./utils";

describe("appendHistory", () => {
  it("gives increasing ids that survive trimming", () => {
    let h = appendHistory([], [echo("a"), echo("b")]);
    expect(h.map((l) => l.id)).toEqual([0, 1]);
    for (let i = 0; i < HISTORY_LIMIT; i++) h = appendHistory(h, [echo(String(i))]);
    expect(h).toHaveLength(HISTORY_LIMIT);
    expect(h.at(-1)?.id).toBe(HISTORY_LIMIT + 1);
  });
});

describe("loadFeedback", () => {
  it("says nothing without a save, and warns about a corrupt one", () => {
    expect(loadFeedback({ status: "empty" })).toEqual([]);
    expect(loadFeedback({ status: "corrupt", backedUp: true })).toEqual([
      { type: "feedback", key: "corruptSave", params: { backedUp: true }, tone: "error" },
    ]);
  });
});
