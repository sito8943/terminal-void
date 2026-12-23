import { describe, expect, it } from "vitest";
import type { GameState } from "@terminal-void/engine";
import type { RoomKey } from "@terminal-void/game";
import { LOCALES } from "../lang";
import { createCharacter, createGame, pathTo } from "../lib/engine";
import { GAME } from "../lib/game";
import { drawWay } from "./mapTree";
import { mapView } from "./mapView";

const at = (room: RoomKey, over: Partial<GameState> = {}): GameState => ({ ...createGame(), character: createCharacter("Ada", "mage"), room, visited: pathTo(room), ...over });
const drawing = (game: GameState, area?: string) => mapView(LOCALES.en, game, area).map?.flatMap(drawWay);

describe("mapView", () => {
  it("a new hero sees the start and the room next to it", () => {
    expect(mapView(LOCALES.en, at("edge_of_void"))).toMatchObject({ lines: ["Boot Sector: levels 1–3", "@ you   ■ visited   □ not yet"], options: [{ label: "Back" }] });
    expect(drawing(at("edge_of_void"))).toEqual(["@ Edge of the Void", "│", "□ Prompt Plaza"]);
  });

  it("marks the chest left, the last camp and the way to another area, and says nothing else", () => {
    const game = at("cache_shrine", { respawn: "stack_ruins" });
    const lines = drawing(game)!;
    const after = (name: string) => lines[lines.findIndex((l) => l.includes(name)) + 1];
    expect(after("Heap Wastes")).toBe("│ Chest");
    expect(after("Stack Ruins")).toBe("│ your last camp");
    expect(lines.at(-1)).toBe("  → Deep Net: levels 3–6");
    expect(drawing({ ...game, searched: ["heap_wastes"] })?.join()).not.toContain("Chest");
  });

  it("side rooms come out to the right, and the way on goes down", () => {
    const lines = drawing(at("null_nave"))!;
    const marsh = lines.findIndex((l) => l.includes("Marsh"));
    expect(lines.slice(marsh + 1, marsh + 4)).toEqual(["├─ □ Echo Server", "│", expect.stringMatching(/^@ /)]);
  });

  it("warns about a boss behind the door until it is defeated", () => {
    const door = at("core_dump");
    expect(drawing(door)?.at(-1)).toBe("  something powerful");
    expect(drawing({ ...door, character: { ...door.character!, defeatedEnemies: ["wight"] } })?.join()).not.toContain("powerful");
  });

  it("other known areas are options, and show no hero", () => {
    const game = at("null_nave");
    expect(mapView(LOCALES.es, game).options.map((o) => o.label)).toHaveLength(2);
    expect(mapView(LOCALES.en, game).options[0]).toEqual({ label: "Boot Sector", effect: { kind: "map", area: "boot_sector" } });
    expect(drawing(game, "boot_sector")?.join()).not.toContain("@");
  });

  it("with every room visited, each one is drawn once and fits a phone", () => {
    const game = at("edge_of_void", { visited: Object.keys(GAME.rooms) });
    for (const t of [LOCALES.en, LOCALES.es]) {
      const lines = Object.keys(GAME.areas).flatMap((area) => mapView(t, game, area).map!.flatMap(drawWay));
      expect(lines.filter((l) => /[@■□]/.test(l))).toHaveLength(Object.keys(GAME.rooms).length);
      for (const line of lines) expect(line.length, line).toBeLessThanOrEqual(36);
    }
  });
});
