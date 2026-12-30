// A small battle to try a skill or a spell, played by the game's own engine: the numbers are the ones players will see.
import { createEngine, createRng, FULL_BUDGET, NO_EFFECTS, type Action, type BattlePhase, type Engine, type GameData, type GameState } from "@terminal-void/engine";
import { gameFrom } from "@terminal-void/loader";
import { idsOf, thingAt, type GameTables, type MoveTable } from "@/shared/lib";

/** HP of each practice enemy: enough to see what a move does, whatever the enemy. */
const FOE_HP = 30;
const FOES = 2;

export interface Trial {
  game: GameData;
  engine: Engine;
  state: GameState;
  rng: () => number;
}

/** Someone in the battle: the hero, or an enemy by position. */
export type Who = "hero" | number;

/** What a move changed, as the engine left it. */
export type TrialChange =
  | { what: "hp"; who: Who; by: number }
  | { what: "tempHp" | "actions" | "attacks"; who: Who; by: number }
  | { what: "gains" | "loses"; who: Who; condition: string }
  | { what: "hidden" | "aiming" | "inspired" | "quickened" | "form" | "marked" | "ran" | "fallen"; who: Who };

/** A skill or a spell. */
export interface Move {
  table: MoveTable;
  id: string;
}

/** A hero that knows it, at half their HP, against two enemies. Null when no class learns it, or the game can't be played yet. */
export function newTrial(data: GameTables, { table, id }: Move, seed: number): Trial | null {
  const [learner] = Object.entries(thingAt(data, table, id).classes ?? {});
  const [foe] = idsOf(data.enemies);
  if (!learner || foe === undefined) return null;
  const [cls, level] = learner;
  try {
    const game = gameFrom(data);
    const engine = createEngine(game);
    const born = engine.createCharacter("", cls);
    const character = { ...born, level, hp: Math.ceil(engine.maxHp(born.stats, level) / 2), mp: engine.maxMp(born.stats, level) };
    const enemies = Array.from({ length: FOES }, (_, i) => ({ ...engine.createEnemy(foe), hp: FOE_HP, maxHp: FOE_HP, number: i + 1 }));
    const phase: BattlePhase = { kind: "battle", enemies, order: ["hero", ...enemies.keys()], budget: FULL_BUDGET, effects: NO_EFFECTS };
    return { game, engine, state: { ...engine.createGame(), character, phase }, rng: createRng(seed) };
  } catch {
    return null;
  }
}

export const battleOf = ({ phase }: GameState): BattlePhase | null => (phase.kind === "battle" ? phase : null);

/** The action of using it, on someone or as the game decides. */
export const actionOf = ({ table, id }: Move, target?: Who): Action => (table === "skills" ? { type: "skill", skill: id, target } : { type: "cast", spell: id, target });

/** Who it can be used on now; empty when nobody has to be picked. Null: it can't be used now. */
export function targetsOf({ game, engine, state }: Trial, { table, id }: Move): readonly Who[] | null {
  const battle = battleOf(state);
  const { character } = state;
  if (!battle || !character) return null;
  const isSpell = table === "spells";
  const can = (target: Who) => (isSpell ? engine.spellError : engine.skillError)(character, battle, id, target) === null;
  const standing = battle.enemies.flatMap(({ hp }, i) => (hp > 0 ? [i] : []));
  const { ally, enemy } = (isSpell ? engine.spellAims : engine.skillAims)(id);
  // One cast after a hit goes at the enemy that was hit.
  if ((!ally && !enemy) || (isSpell && game.spells[id]?.afterHit)) return can(standing[0] ?? 0) ? [] : null;
  const targets = [...(ally ? ["hero" as const] : []), ...(enemy ? standing : [])].filter(can);
  return targets.length > 0 ? targets : null;
}

const conditionsOf = ({ effects }: BattlePhase, who: Who): readonly string[] => (who === "hero" ? effects.heroConditions : (effects.conditions[who] ?? []));
const attacksOf = ({ budget }: BattlePhase): number => budget.attacks + (budget.unarmed?.count ?? 0);

const more = (what: "tempHp" | "actions" | "attacks", by: number): TrialChange[] => (by > 0 ? [{ what, who: "hero", by }] : []);
const turned = (what: "hidden" | "aiming" | "inspired" | "quickened" | "form", is: unknown, was: unknown): TrialChange[] => (is && !was ? [{ what, who: "hero" }] : []);

/** What is different after a move. */
export function changesOf(before: GameState, after: GameState): TrialChange[] {
  const [was, now] = [battleOf(before), battleOf(after)];
  const hero = (after.character?.hp ?? 0) - (before.character?.hp ?? 0);
  const own: TrialChange[] = hero === 0 ? [] : [{ what: "hp", who: "hero", by: hero }];
  if (!was || !now) return own;
  const { marked } = now.effects;
  return [
    ...own,
    ...more("tempHp", (now.effects.tempHp ?? 0) - (was.effects.tempHp ?? 0)),
    // A new turn gives them back anyway.
    ...(now.effects.round === was.effects.round ? [...more("actions", now.budget.actions - was.budget.actions), ...more("attacks", attacksOf(now) - attacksOf(was))] : []),
    ...turned("hidden", now.effects.hidden, was.effects.hidden),
    ...turned("aiming", now.effects.aiming, was.effects.aiming),
    ...turned("inspired", now.effects.inspired, was.effects.inspired),
    ...turned("quickened", now.budget.quickened, was.budget.quickened),
    ...turned("form", now.effects.form, was.effects.form),
    ...(marked !== null && marked !== was.effects.marked ? [{ what: "marked" as const, who: marked }] : []),
    ...(now.effects.ran ?? []).filter((who) => !was.effects.ran?.includes(who)).map((who) => ({ what: "ran" as const, who })),
    ...now.enemies.flatMap(({ hp }, who): TrialChange[] => {
      const by = hp - (was.enemies[who]?.hp ?? hp);
      return by === 0 ? [] : [{ what: "hp", who, by }, ...(hp <= 0 ? [{ what: "fallen" as const, who }] : [])];
    }),
    ...(["hero", ...now.enemies.keys()] as const).flatMap((who): TrialChange[] => {
      const [had, has] = [conditionsOf(was, who), conditionsOf(now, who)];
      return [
        ...has.filter((one) => !had.includes(one)).map((condition) => ({ what: "gains" as const, who, condition })),
        ...had.filter((one) => !has.includes(one)).map((condition) => ({ what: "loses" as const, who, condition })),
      ];
    }),
  ];
}

/** Plays a move: the trial after it, and what changed. */
export function play(trial: Trial, action: Action): { trial: Trial; changes: TrialChange[] } {
  const { state } = trial.engine.step(trial.state, action, trial.rng);
  return { trial: { ...trial, state }, changes: changesOf(trial.state, state) };
}
