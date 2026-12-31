import { describe, expect, it } from "vitest";
import { echo, engineLine } from "@/shared/lib/session/utils";
import { spokenIds } from "./utils";

const offer = engineLine({ key: "quest.offer", params: { npc: "Mara", quest: "Rats" }, tone: "info" });
const start = engineLine({ key: "quest.start", params: { quest: "Rats" }, tone: "good" });
const numbered = (...entries: ReturnType<typeof echo>[]) => entries.map((entry, id) => ({ ...entry, id }));

describe("spokenIds", () => {
  it("takes the last thing told about a quest, and that it began", () => {
    expect(spokenIds(numbered(offer, start, echo("x"), offer, start, echo("y")))).toEqual(new Set([3, 4]));
  });

  it("is empty when nobody told anything", () => {
    expect(spokenIds(numbered(start, echo("x")))).toEqual(new Set());
  });
});
