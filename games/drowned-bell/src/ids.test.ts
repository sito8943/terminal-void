import { TERMINAL_VOID } from "@terminal-void/game";
import { expect, it } from "vitest";
import { GAME } from ".";

/** The checks the rules themselves ask for, so both games have them. */
const SHARED = new Set(["sneak", "spot"]);

const idsOf = (game: typeof GAME): string[] =>
  Object.values(game)
    .filter((table): table is object => typeof table === "object" && table !== game.rules)
    // Tables keyed by another table's ids (starter weapons, shop…) add nothing new.
    .flatMap((table) => Object.keys(table));

it("shares no content id with Terminal Void", () => {
  const theirs = new Set(idsOf(TERMINAL_VOID));
  expect(idsOf(GAME).filter((id) => theirs.has(id) && !SHARED.has(id))).toEqual([]);
});
