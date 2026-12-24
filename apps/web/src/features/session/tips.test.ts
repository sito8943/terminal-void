import { createRng, type MessageKey } from "@terminal-void/engine";
import { describe, expect, it } from "vitest";
import { LOCALES } from "@/lang";
import { createGame } from "@/shared/lib/engine";
import { SCREENS } from "@/shared/lib/screens";
import { createSession, engineLine, type Session, type Turn } from "@/shared/lib/session";
import { submitText } from "./session";
import { DEFAULT_SETTINGS } from "@/shared/lib/settings";
import { TIP_IDS, tipFor } from "@/shared/lib/tips";

const ctx = { t: LOCALES.en, dice: DEFAULT_SETTINGS.dice, rng: createRng(1) };

const hero = (classKey: string): Session =>
  ["new", "human", "female", classKey, "Ada"].reduce((s, command) => submitText(ctx, s, command).session, createSession(createGame()));

const turn = (session: Session, ...entries: Turn["entries"]) => ({ session, entries });
const said = (key: MessageKey) => engineLine({ key, params: {}, tone: "info" } as never);
const atLevel = (s: Session, level: number): Session => ({ ...s, game: { ...s.game, character: { ...s.game.character!, level } } });
const encounter = (s: Session): Session => ({ ...s, game: { ...s.game, phase: { kind: "encounter", enemies: [] } } });

describe("tipFor", () => {
  const s = hero("mage");

  it("has nothing to say about an ordinary turn", () => {
    expect(tipFor(s, turn(s), [])).toBeNull();
  });

  it("knows the moment of each tip", () => {
    expect(tipFor(s, turn(encounter(s)), [])).toBe("encounter");
    expect(tipFor(s, turn(s, said("battle.turn")), [])).toBe("turn");
    expect(tipFor(s, turn(s, said("battle.miss")), [])).toBe("armor");
    expect(tipFor(s, turn({ ...s, battleMenu: { kind: "spells" } }), [])).toBe("magic");
    expect(tipFor(s, turn({ ...s, screen: SCREENS.spells }), [])).toBe("magic");
    expect(tipFor(s, turn(s, said("camp.made")), [])).toBe("camp");
    expect(tipFor(s, turn(s, said("battle.levelUp")), [])).toBe("level");
  });

  it("shows one at a time, and each only once", () => {
    const both = turn(s, said("battle.miss"), said("battle.turn"));
    expect(tipFor(s, both, [])).toBe("turn");
    expect(tipFor(s, both, ["turn"])).toBe("armor");
    expect(tipFor(s, both, ["turn", "armor"])).toBeNull();
  });

  it("leaves the basic ones out for a hero past level 1", () => {
    const veteran = atLevel(s, 3);
    expect(tipFor(veteran, turn(encounter(veteran), said("battle.miss"), said("battle.turn")), [])).toBeNull();
    expect(tipFor(veteran, turn(veteran, said("camp.made")), [])).toBe("camp");
  });

  it("has a text for each in every language", () => {
    for (const t of Object.values(LOCALES)) {
      for (const id of TIP_IDS) expect(t.feedback.tip({ id })).toMatch(/^(Tip|Consejo): ./);
    }
  });
});
