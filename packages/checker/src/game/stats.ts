// Stat scores (Strength, Dexterity…): the classes' and what races add to them.

import { idsOf, isObj, list, rowsOf, str } from "../data";
import { error, suggestion } from "../report";
import { savesOf } from "./utils";
import type { Problem } from "../types";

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
  const main = idsOf(game.stats).length === 0 ? [] : rowsOf(game.classes).filter(([, c]) => c.mainStat === undefined).map(([k]) => error(`classes.${k}.mainStat`, `Its weapon attacks, damage and spells need a main stat. Add "mainStat", like "str".`));
  return [...main, ...shape("classes"), ...shape("races"), ...shape("enemies"), ...scores, ...bonuses, ...enemies];
}
