import { describe, expect, it } from "vitest";
import { type GameState } from "@terminal-void/engine";
import { createCharacter, createEnemy, createGame } from "@/shared/lib/engine";
import { LOCALES } from "@/lang";
import { SCREENS } from "@/shared/lib/screens";
import { DEFAULT_SETTINGS } from "@/shared/lib/settings";
import { buildView } from "./buildView";
import { matchCommand, foeLine } from "@/shared/views/utils";

const met = (classKey: "rogue" | "warrior"): GameState => ({
  ...createGame(),
  character: createCharacter("Ada", classKey),
  phase: { kind: "encounter", enemies: [createEnemy("orc")] },
});
const view = (lang: "en" | "es", classKey: "rogue" | "warrior") =>
  buildView(LOCALES[lang], met(classKey), SCREENS.menu, DEFAULT_SETTINGS.dice);

describe("encounterView", () => {
  it("replaces the game menu with fight or sneak", () => {
    const v = view("en", "warrior");
    expect(v.title).toBe("Encounter");
    expect(v.options.map((o) => o.label)).toEqual(["Fight", "Sneak past"]);
    expect(matchCommand(v, "sneak")?.effect).toEqual({ kind: "action", action: { type: "sneak" } });
    expect(view("es", "warrior").options.map((o) => o.label)).toEqual(["Luchar", "Pasar a escondidas"]);
  });

  it("shows each enemy's HP and armor", () => {
    expect(view("en", "warrior").foes?.map(foeLine)).toEqual(["Orc  HP 15/15   Armor 13"]);
    expect(view("es", "warrior").foes?.map(foeLine)).toEqual(["Orco  PV 15/15   Armadura 13"]);
  });

  it("says who to draw", () => {
    expect(view("en", "warrior").foes?.map((f) => f.enemy.id)).toEqual(["orc"]);
  });

  it("shows this hero's chance to sneak", () => {
    // Against the orc's WIS 11 (10): the warrior's DEX +1, the rogue's +7.
    expect(view("en", "warrior").options[1]?.detail).toBe("60% chance, against the Orc");
    expect(view("en", "rogue").options[1]?.detail).toBe("90% chance, against the Orc");
    expect(view("es", "rogue").options[1]?.detail).toBe("90% de éxito, contra Orco");
  });

  it("keeps the rest behind each option's tip", () => {
    const [fight, sneak] = view("en", "warrior").options;
    expect(fight?.detail).toBeUndefined();
    expect(fight?.tip).toContain("Win XP and gold");
    expect(sneak?.tip).toContain("No XP or gold");
  });

  it("the roll can be hidden, the result can't", () => {
    const text = LOCALES.en.messages["check.sneak.success"];
    const roll = { roll: 12, bonus: 1, target: 13 };
    expect(text(roll, DEFAULT_SETTINGS.dice)).toContain("12 + 1 = 13 (needs 13)");
    expect(text(roll, { ...DEFAULT_SETTINGS.dice, check: false })).toBe("You slip past without a sound.");
  });
});
