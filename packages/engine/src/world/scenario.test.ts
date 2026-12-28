import { expect, it } from "vitest";
import { ROOM_KEYS, ROOMS, scenarioOf } from "../test/helpers";

it("says the scenario of a room", () => {
  for (const room of ROOM_KEYS) expect(scenarioOf(room)).toBe(ROOMS[room].scenario);
});
