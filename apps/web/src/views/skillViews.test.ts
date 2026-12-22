import { describe, expect, it } from "vitest";
import { createCharacter, createEnemy, createGame, NO_EFFECTS, type BattlePhase } from "@terminal-void/engine";
import { LOCALES } from "../lang";
import { SCREENS } from "../lib/screens";
import { DEFAULT_SETTINGS } from "../lib/settings";
import { battleView } from "./battleView";
import { buildView } from "./buildView";
import { characterView } from "./characterView";
import { SRD_ATTRIBUTION } from "./constants";
import { matchOption } from "./utils";

const battle = (over: Partial<BattlePhase> = {}): BattlePhase => ({
  kind: "battle", enemies: [createEnemy("orc"), createEnemy("wolf")], heroFirst: true, effects: NO_EFFECTS, ...over,
});
const labels = (cls: "warrior" | "hunter" | "rogue", b: BattlePhase, lang: "en" | "es" = "en") =>
  battleView(LOCALES[lang], createCharacter("Ada", cls), b).options.map((o) => o.label);

describe("skills on screen", () => {
  it("aimed skills get one option per enemy; typed commands work", () => {
    const view = battleView(LOCALES.en, createCharacter("Ada", "hunter"), battle());
    expect(view.options.map((o) => o.label)).toEqual([
      "Attack Orc", "Attack Wolf", "Hunter's Mark Orc (1 left)", "Hunter's Mark Wolf (1 left)", "Volley (1 left)", "Use potion", "Flee",
    ]);
    expect(matchOption(view.options, "hunter's mark wolf")?.effect).toEqual({ kind: "action", action: { type: "skill", skill: "hunters_mark", target: 1 } });
  });

  it("skills that can't be used now are not offered", () => {
    expect(labels("rogue", battle({ heroFirst: false })).join()).not.toMatch(/Sneak/);
    expect(labels("rogue", battle({ heroFirst: false, effects: { ...NO_EFFECTS, hidden: true } })).join()).toMatch(/Sneak Attack Orc \(2 left\)/);
    expect(labels("hunter", battle({ effects: { ...NO_EFFECTS, used: { volley: 1 } } })).join()).not.toMatch(/Volley/);
    expect(labels("warrior", battle()).join()).not.toMatch(/Second Wind/); // full HP
  });

  it("shows who is hidden and who is marked", () => {
    const view = battleView(LOCALES.es, createCharacter("Ada", "hunter"), battle({ effects: { used: {}, hidden: true, marked: 1 } }));
    expect(view.lines[0]).toMatch(/\(oculto\)$/);
    expect(view.lines[2]).toMatch(/Lobo.*\(marcado\)$/);
  });

  it("the character sheet explains them", () => {
    expect(characterView(LOCALES.en, createCharacter("Ada", "rogue")).lines.join("\n")).toMatch(/Sneak Attack \(2 per battle\): extra damage/);
  });

  it("credits show the SRD attribution in every language", () => {
    for (const t of Object.values(LOCALES)) expect(buildView(t, createGame(), SCREENS.credits, DEFAULT_SETTINGS.dice).lines).toEqual([SRD_ATTRIBUTION]);
  });
});
