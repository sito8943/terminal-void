// Stat scores (Strength, Dexterity…): the classes' and what races add to them.

import { idsOf, isObj, list, obj, rowsOf, str } from "../data";
import { error, suggestion } from "../report";
import { savesOf } from "./utils";
import type { Problem } from "../types";

/** What a stat can do besides being a save. */
const STAT_ROLES = ["armor", "hp", "initiative"];

const MIN_SCORE = 1;
const MAX_SCORE = 30;

const whole = (value: unknown): value is number => Number.isInteger(value);

export function stats(game: Record<string, unknown>): Problem[] {
  const shape = (table: string) =>
    rowsOf(game[table]).flatMap(([k, row]) =>
      row.stats !== undefined && !isObj(row.stats) ? [error(`${table}.${k}.stats`, `This has to be a table of scores by stat, like { "str": 15, "dex": 12 }.`)] : [],
    );
  const scores = rowsOf(game.classes).flatMap(([k, c]) =>
    Object.entries(isObj(c.stats) ? c.stats : {})
      .filter(([, score]) => !whole(score) || score < MIN_SCORE || score > MAX_SCORE)
      .map(([id, score]) => error(`classes.${k}.stats.${id}`, `A score is a whole number from ${MIN_SCORE} to ${MAX_SCORE} (10 is average). It is ${JSON.stringify(score)}.`)),
  );
  const bonuses = rowsOf(game.races).flatMap(([k, r]) =>
    Object.entries(isObj(r.stats) ? r.stats : {})
      .filter(([, bonus]) => !whole(bonus))
      .map(([id, bonus]) => error(`races.${k}.stats.${id}`, `What a race adds to a score is a whole number, like 2. It is ${JSON.stringify(bonus)}.`)),
  );
  const enemies = rowsOf(game.enemies).flatMap(([k, e]) => [
    ...(isObj(e.saves)
      ? [error(`enemies.${k}.saves`, `"saves" is now the list of saves it is good at, like ["con"]; its numbers come from its scores. Move them to "stats": a save of +2 is a score of 14.`)]
      : list(e.saves).flatMap((save, i) => (savesOf(game).includes(str(save) ?? "") ? [] : [error(`enemies.${k}.saves[${i}]`, `There is no save "${String(save)}". ${suggestion(str(save) ?? "", savesOf(game))}`)]))),
    ...Object.entries(isObj(e.stats) ? e.stats : {})
      .filter(([, score]) => !whole(score) || score < MIN_SCORE || score > MAX_SCORE)
      .map(([id, score]) => error(`enemies.${k}.stats.${id}`, `A score is a whole number from ${MIN_SCORE} to ${MAX_SCORE} (10 is average). It is ${JSON.stringify(score)}.`)),
  ]);
  const statFor = obj(obj(game.rules).statFor);
  const roles = [
    ...Object.keys(statFor).filter((role) => !STAT_ROLES.includes(role)).map((role) => error(`rules.statFor.${role}`, `A stat can do: ${STAT_ROLES.join(", ")}. ${suggestion(role, STAT_ROLES)}`)),
    ...(idsOf(game.stats).length === 0 && obj(game.rules).conBonus === undefined && statFor.hp === undefined ? [error("rules.conBonus", `HP need a CON bonus each level: add "conBonus", like 2.`)] : []),
    ...(idsOf(game.stats).length > 0 && statFor.hp === undefined && obj(game.rules).conBonus === undefined ? [error("rules.statFor.hp", `Say which stat adds to HP each level: "statFor": { "hp": "con" }, or give "conBonus".`)] : []),
    ...rowsOf(game.classes).flatMap(([k, c]) => (c.armorStatMax === undefined || (whole(c.armorStatMax) && c.armorStatMax >= 0) ? [] : [error(`classes.${k}.armorStatMax`, `This is the most the armor stat adds to AC: a whole number, 0 or more (heavy armor: 0). It is ${JSON.stringify(c.armorStatMax)}.`)])),
  ];
  const hasStats = idsOf(game.stats).length > 0;
  const plainChecks = rowsOf(game.checks).filter(([, c]) => !hasStats || c.stat === undefined);
  const rules = obj(game.rules);
  const checks = [
    ...(plainChecks.length > 0 && (rules.checkBonus === undefined || rules.checkExpertBonus === undefined)
      ? [error("rules.checkBonus", `The check "${plainChecks[0]?.[0]}" has no stat: give "checkBonus" and "checkExpertBonus" (like 1 and 6), or give it a "stat".`)]
      : []),
    ...rowsOf(game.enemies).flatMap(([k, e]) => Object.entries(obj(e.checks)).flatMap(([id, bonus]) => (whole(bonus) ? [] : [error(`enemies.${k}.checks.${id}`, `This is its bonus in the check: a whole number, like 6. It is ${JSON.stringify(bonus)}.`)]))),
  ];
  const main = idsOf(game.stats).length === 0 ? [] : rowsOf(game.classes).filter(([, c]) => c.mainStat === undefined).map(([k]) => error(`classes.${k}.mainStat`, `Its weapon attacks, damage and spells need a main stat. Add "mainStat", like "str".`));
  return [...roles, ...checks, ...main, ...shape("classes"), ...shape("races"), ...shape("enemies"), ...scores, ...bonuses, ...enemies];
}
