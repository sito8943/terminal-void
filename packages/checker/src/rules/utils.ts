import { EFFECTS, type EffectForms, type EffectKind, type EffectMoment } from "@terminal-void/engine";
import { idsOf, type Obj } from "../data";
import { savesOf } from "../game/utils";
import { FORMS } from "./constants";
import type { GameIds, MoveTable } from "./types";

const ONE_OF = { skills: "skill", spells: "spell" } as const;

/** The kind and the moment of a form. `isUsual`: the kind happens then when it doesn't say. */
export function whenOf(form: keyof EffectForms): { kind: EffectKind; when: EffectMoment; isUsual: boolean } {
  const [kind, when] = form.split(".") as [EffectKind, EffectMoment];
  return { kind, when, isUsual: Object.keys(EFFECTS[kind])[0] === when };
}

/** The forms of effects this table can have. */
export const formsIn = (table: MoveTable): (keyof EffectForms)[] =>
  (Object.keys(FORMS) as (keyof EffectForms)[]).filter((form) => {
    const { kind, when } = whenOf(form);
    const only = EFFECTS[kind][when]?.only;
    return only === undefined || only === ONE_OF[table];
  });

/** Empty lists for what the game doesn't have, and for no game at all. */
export const idsOfGame = (game: Obj): GameIds => ({
  stats: idsOf(game.stats),
  saves: Object.keys(game).length > 0 ? savesOf(game) : [],
  conditions: idsOf(game.conditions),
  damageTypes: idsOf(game.damageTypes),
  enemyTypes: idsOf(game.enemyTypes),
  checks: idsOf(game.checks),
  spells: idsOf(game.spells),
  skills: idsOf(game.skills),
  enemies: idsOf(game.enemies),
  classes: idsOf(game.classes),
});
