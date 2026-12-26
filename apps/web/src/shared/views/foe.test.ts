import { expect, it } from "vitest";
import type { Message, MessageParams } from "@terminal-void/engine";
import { LOCALES, type Locale } from "@/lang";
import { formatMessage } from "@/lang/utils";
import { DEFAULT_SETTINGS } from "@/shared/lib/settings";
import { createEnemy } from "@/shared/lib/engine";
import { damageTypeName, toFoe } from "./utils";

it("an enemy's texts can be its name alone, or a name with what players read about it", () => {
  const en = LOCALES.en;
  const withAbout = { ...en, content: { ...en.content, enemies: { ...en.content.enemies, orc: { name: "Orc", description: "Medium humanoid. It fights with Greataxe." } } } } as Locale;
  expect(toFoe(withAbout, createEnemy("orc"))).toMatchObject({ name: "Orc", description: "Medium humanoid. It fights with Greataxe." });
  expect(toFoe(en, createEnemy("orc"))).toMatchObject({ name: "Orc" });
  expect(toFoe(en, createEnemy("orc")).description).toBeUndefined();
});

const used = ({ enemy, target, damage }: { enemy: string; target: string; damage: number }) => `${enemy} bites ${target}: ${damage} damage.`;
const params = (attack: string): MessageParams["battle.hit"] => ({ attacker: { ref: "enemy", id: "wolf" }, target: "Ada", damage: 5, plus: 0, weapon: { ref: "attack", id: attack }, roll: 15, other: 0, advantage: 0, bonus: 4, ac: 12, crit: 20, dice: "2d4", diceRoll: 5 });
const hit = (attack: string, key: "battle.hit" | "battle.crit" = "battle.hit"): Message => (key === "battle.hit" ? { key, params: params(attack), tone: "bad" } : { key, params: params(attack), tone: "bad" });

it("an enemy's attack says its hits with the game's line when it has one, else the app's", () => {
  const en = LOCALES.en;
  const withLine = { ...en, content: { ...en.content, attacks: { ...en.content.attacks, bite: { name: "Bite", used } } } } as Locale;
  const hidden = { ...DEFAULT_SETTINGS.dice, attack: false, damage: false };
  expect(formatMessage(withLine, hit("bite"), hidden)).toBe("Wolf bites Ada: 5 damage.");
  expect(formatMessage(en, hit("bite", "battle.crit"), hidden)).toBe("Critical hit! Wolf hits Ada with its Bite for 5 damage.");
  expect(formatMessage(withLine, hit("bite", "battle.crit"), hidden)).toBe("Critical hit! Wolf bites Ada: 5 damage.");
});

it("a damage type's name is the same alone or beside what it is", () => {
  const en = LOCALES.en;
  const withAbout = { ...en, content: { ...en.content, damageTypes: { slashing: { name: "Slashing", description: "Claws, cutting objects." } } } } as Locale;
  expect(damageTypeName(withAbout, "slashing")).toBe("slashing");
  expect(damageTypeName({ ...en, content: { ...en.content, damageTypes: { slashing: "Slashing" } } } as Locale, "slashing")).toBe("slashing");
});
