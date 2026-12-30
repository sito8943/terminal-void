import { EFFECTS, type EffectForms } from "@terminal-void/engine";
import { describe, expect, it } from "vitest";
import type { Obj } from "../data";
import { fits } from "../test/schema";
import { FORMS } from "./constants";
import { moveGuide } from "./guide";
import { moveSchema } from "./schema";
import { formsIn, whenOf } from "./utils";

const forms = Object.keys(FORMS) as (keyof EffectForms)[];
const skill = (effect: Obj, more: Obj = {}): Obj => ({ grit: { cost: "action", effects: [effect], ...more } });
const spell = (effect: Obj, more: Obj = {}): Obj => ({ bolt: { cost: 1, effects: [effect], ...more } });

describe("the rules of effects", () => {
  it("has every kind at every moment of the engine", () => {
    expect(forms.toSorted()).toEqual(Object.entries(EFFECTS).flatMap(([kind, moments]) => Object.keys(moments).map((when) => `${kind}.${when}`)).toSorted());
  });
});

describe("the JSON schema", () => {
  const skills = moveSchema("skills") as Obj;
  const spells = moveSchema("spells") as Obj;

  it.each(forms)("takes the example of %s, only where it goes", (form) => {
    const { example } = FORMS[form];
    expect(fits(skill(example), skills)).toBe(formsIn("skills").includes(form));
    expect(fits(spell(example), spells)).toBe(formsIn("spells").includes(form));
    // It says when it happens, unless that is the usual moment.
    expect("when" in example).toBe(!whenOf(form).isUsual);
  });

  it.each<[string, Obj]>([
    ["a kind there isn't", { do: "aim" }],
    ["a field there isn't", { do: "damage", dice: "1d6", damagetype: "fire" }],
    ["a moment its kind doesn't have", { do: "damage", when: "always", dice: "1d6" }],
    ["somebody it can't be for", { do: "heal", to: "enemy", dice: "1d6" }],
    ["nothing to roll", { do: "damage" }],
    ["dice that aren't", { do: "damage", dice: "six" }],
    ["two ways to land", { do: "damage", dice: "1d6", roll: "attack", save: "con" }],
    ["a field without the one it goes with", { do: "damage", dice: "1d6", onSave: "none" }],
    ["two things at once", { do: "roll", dice: "1d6", gives: "advantage" }],
    ["a field for others", { do: "damage", dice: "1d6", maxTargets: 2 }],
    ["an attack on everyone", { do: "damage", to: "all", dice: "1d6", roll: "attack" }],
    ["a save of its own user", { do: "condition", to: "self", condition: "prone", save: "con" }],
  ])("refuses %s", (_, effect) => {
    expect(fits(skill(effect), skills)).toBe(false);
  });

  it("takes only the ids of the game, when it has them", () => {
    const game = { stats: { str: {}, con: {} }, damageTypes: { fire: {} }, classes: { mage: {} }, skills: { grit: {} } };
    const own = moveSchema("spells", game) as Obj;
    const fire = { do: "damage", dice: "1d8", stat: "main", damageType: "fire", save: "con" };
    expect(fits(spell(fire, { classes: { mage: 1 } }), own)).toBe(true);
    expect(fits(spell({ ...fire, damageType: "ice" }), own)).toBe(false);
    expect(fits(spell({ ...fire, save: "wis" }), own)).toBe(false);
    expect(fits(spell(fire, { classes: { monk: 1 } }), own)).toBe(false);
  });
});

describe("the guide", () => {
  it("shows every effect with its example, and the ids of the game", () => {
    const guide = moveGuide({ conditions: { prone: {}, dizzy: {} } });
    const examples = [...guide.matchAll(/^\{.*\}$/gm)].map(([line]) => JSON.parse(line));
    expect(examples).toEqual(forms.map((form) => FORMS[form].example));
    expect(guide).toContain("- Conditions: `prone`, `dizzy`");
    expect(moveGuide()).not.toContain("The ids of this game");
  });
});
