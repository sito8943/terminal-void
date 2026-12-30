// The rules as a JSON schema (draft 2020-12) of data/skills.json or data/spells.json, for an editor or an AI that writes them.

import { EFFECTS, MAIN_STAT, type EffectRule } from "@terminal-void/engine";
import { FORMS, MOVE_FIELDS } from "./constants";
import { formsIn, idsOfGame, whenOf } from "./utils";
import type { FieldRule, Fields, FieldType, GameIds, MoveTable } from "./types";
import type { Obj } from "../data";

type Schema = Readonly<Record<string, unknown>>;

const LEVEL = "^[1-9][0-9]*$";
const ref = (name: string): Schema => ({ $ref: `#/$defs/${name}` });
const whole = (minimum: number, maximum?: number): Schema => ({ type: "integer", minimum, ...(maximum !== undefined && { maximum }) });
const listOf = (items: Schema): Schema => ({ type: "array", items, minItems: 1 });
const byLevelOf = (value: Schema): Schema => ({ type: "object", patternProperties: { [LEVEL]: value }, additionalProperties: false, minProperties: 1 });
const table = (properties: Record<string, Schema>, required: readonly string[] = []): Schema => ({ type: "object", properties, required, additionalProperties: false });

/** One of the ids of the game, or any text without them. */
const idIn = (ids: readonly string[]): Schema => (ids.length > 0 ? { enum: ids } : { type: "string", minLength: 1 });

/** What the types of the fields share, written once. */
const definitions = (ids: GameIds): Record<string, Schema> => ({
  dice: { type: "string", pattern: "^[0-9]+d[0-9]+( ?[+-] ?[0-9]+)?$", description: 'Dice, like "2d6" or "1d8+2"' },
  stat: { ...idIn(ids.stats.length > 0 ? [...ids.stats, MAIN_STAT] : []), description: `The id of a stat, or "${MAIN_STAT}": the main stat of the hero's class` },
  save: idIn(ids.saves),
  condition: idIn(ids.conditions),
  damageType: idIn(ids.damageTypes),
  enemy: idIn(ids.enemies),
});

const DICE_BY_LEVEL = byLevelOf(ref("dice"));

function valueOf(type: FieldType, ids: GameIds): Schema {
  if (typeof type === "object") return { enum: type.oneOf };
  switch (type) {
    case "dice":
    case "stat":
    case "save":
    case "condition":
    case "damageType":
      return ref(type);
    case "diceByLevel":
      return DICE_BY_LEVEL;
    case "whole":
      return whole(0);
    case "count":
      return whole(1);
    case "d20":
      return whole(2, 20);
    case "share":
      return { type: "number", exclusiveMinimum: 0, maximum: 1 };
    case "flag":
      return { const: true };
    case "uses":
      return { anyOf: [whole(1), { ...table({ perLevel: whole(0), stat: ref("stat") }), minProperties: 1 }] };
    case "learners":
      return ids.classes.length > 0 ? table(Object.fromEntries(ids.classes.map((id) => [id, whole(1)]))) : { type: "object", additionalProperties: whole(1) };
    case "effects":
      return listOf(ref("effect"));
    case "stats":
      return listOf(ref("stat"));
    case "saves":
      return { anyOf: [ref("save"), listOf(ref("save"))] };
    case "damageTypes":
      return listOf(ref("damageType"));
    case "extraDamage":
      return listOf(table({ damage: ref("dice"), damageType: ref("damageType"), against: listOf(idIn(ids.enemyTypes)) }, ["damage", "damageType"]));
    case "sendsBack":
      return table({ dice: ref("dice"), byLevel: DICE_BY_LEVEL, stat: ref("stat"), save: ref("save"), dcStat: ref("stat"), spends: idIn(ids.skills) }, ["dice", "save", "dcStat"]);
    case "check":
      return idIn(ids.checks);
    case "spell":
      return idIn(ids.spells);
    case "spells":
      return listOf(idIn(ids.spells));
    case "skill":
      return idIn(ids.skills);
    case "enemies":
      return listOf(ref("enemy"));
    case "forms":
      return byLevelOf(ref("enemy"));
  }
}

/** Some fields go only in an effect for some: `usual` is who it is for when it doesn't say. */
function targetRules(field: string, { to }: FieldRule, usual: string): Schema[] {
  if (to === undefined) return [];
  const isUsual = (to as readonly string[]).includes(usual);
  return [{ anyOf: [{ not: { required: [field] } }, { properties: { to: { enum: to } }, ...(!isUsual && { required: ["to"] }) }] }];
}

const having = (names: readonly string[]): Schema[] => names.map((name) => ({ required: [name] }));

/** A group of fields with what each one needs around it. `own`: what the group has besides them. */
function groupOf({ fields, needed = [], any = [], one = [] }: Fields, ids: GameIds, own: Record<string, Schema> = {}, required: readonly string[] = [], usual = ""): Schema {
  const known = Object.entries(fields).flatMap(([name, rule]) => (rule === null ? [] : [[name, rule] as const]));
  const dependentRequired = Object.fromEntries(known.flatMap(([name, { needs }]) => (needs === undefined ? [] : [[name, needs]])));
  const allOf = known.flatMap(([name, rule]) => [...(rule.not ?? []).map((other) => ({ not: { required: [name, other] } })), ...targetRules(name, rule, usual)]);
  return {
    ...table({ ...own, ...Object.fromEntries(known.map(([name, { type, about }]) => [name, { ...valueOf(type, ids), description: about }])) }, [...required, ...needed]),
    ...(any.length > 0 && { anyOf: having(any) }),
    ...(one.length > 0 && { oneOf: having(one) }),
    ...(Object.keys(dependentRequired).length > 0 && { dependentRequired }),
    ...(allOf.length > 0 && { allOf }),
  };
}

/** Everything a file of skills or of spells can say. `game`: its data, to take only the ids it has. */
export function moveSchema(moves: MoveTable, game: Obj = {}): Schema {
  const ids = idsOfGame(game);
  const effects = formsIn(moves).map((form) => {
    const { kind, when, isUsual } = whenOf(form);
    const { to } = (EFFECTS[kind] as Record<string, EffectRule>)[when]!;
    const own = { do: { const: kind }, when: { const: when }, to: { enum: to } };
    return { title: `${kind}, ${when}`, description: FORMS[form].about, ...groupOf(FORMS[form], ids, own, isUsual ? ["do"] : ["do", "when"], to[0]) };
  });
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    title: `data/${moves}.json`,
    type: "object",
    additionalProperties: ref("move"),
    $defs: { move: groupOf(MOVE_FIELDS[moves], ids), effect: { oneOf: effects }, ...definitions(ids) },
  };
}
