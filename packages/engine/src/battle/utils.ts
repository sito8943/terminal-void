import { addDefeated, gainXp, rollDamage, takeDamage } from "../character";
import { CRIT_MULTIPLIER, CRIT_ROLL, DEFEAT_GOLD_LOSS, DODGE_TARGET, FUMBLE_ROLL } from "../data";
import { d20, formatDice } from "../dice";
import { appendLog } from "../log";
import { line, msg, nameOf, ref } from "../messages";
import type { Rng } from "../rng";
import { defensePower, maxHp } from "../stats";
import type { StepResult } from "../step/types";
import type { Character, Enemy, GameState, Message } from "../types";
import type { Fighter, HeroMove, Turn } from "./types";

/** Shows a message and writes it to the battle log. */
export const say = (turn: Turn, message: Message): Turn => ({
  ...turn,
  messages: [...turn.messages, message],
  log: [...turn.log, message],
});

/** Shows a message without logging it. */
export const show = (turn: Turn, ...messages: Message[]): Turn => ({
  ...turn,
  messages: [...turn.messages, ...messages],
});

/** Logs an entry without showing it. */
export const record = (turn: Turn, entry: Message): Turn => ({ ...turn, log: [...turn.log, entry] });

/**
 * One attack with dice: d20 → 1 miss, 20 critical (weapon dice ×2, can't be dodged), otherwise the
 * target may dodge with d20 + DEF ≥ DODGE_TARGET, else a normal hit. Damage = ATK + weapon dice.
 */
export function strike<T extends Fighter>(attacker: Fighter, target: T, rng: Rng): { target: T; message: Message } {
  const names = { attacker: nameOf(attacker), target: nameOf(target) };
  const attack = { roll: d20(rng), fumble: FUMBLE_ROLL, crit: CRIT_ROLL };
  if (attack.roll === FUMBLE_ROLL) return { target, message: msg("battle.miss", { attacker: names.attacker, ...attack }, "warn") };

  const dice = formatDice(attacker.weapon.damage);

  if (attack.roll === CRIT_ROLL) {
    const { damage, weaponRoll } = rollDamage(attacker, rng, CRIT_MULTIPLIER);
    const message = msg("battle.crit", { ...names, damage, ...attack, dice, diceRoll: weaponRoll }, "warn");
    return { target: takeDamage(target, damage), message };
  }

  const dodge = { dodgeRoll: d20(rng), defense: defensePower(target.stats, target.level), dodgeTarget: DODGE_TARGET };
  if (dodge.dodgeRoll + dodge.defense >= DODGE_TARGET) {
    return { target, message: msg("battle.dodge", { ...names, ...attack, ...dodge }, "warn") };
  }

  const { damage, weaponRoll } = rollDamage(attacker, rng);
  const message = msg("battle.hit", { ...names, damage, ...attack, ...dodge, dice, diceRoll: weaponRoll });
  return { target: takeDamage(target, damage), message };
}

export function heroStrike(turn: Turn, rng: Rng): Turn {
  const r = strike(turn.character, turn.enemy, rng);
  return say({ ...turn, enemy: r.target }, r.message);
}

export function enemyStrike(turn: Turn, rng: Rng): Turn {
  const r = strike(turn.enemy, turn.character, rng);
  return say({ ...turn, character: r.target }, r.message);
}

const bothAlive = (t: Turn) => t.character.hp > 0 && t.enemy.hp > 0;

/** Both roll d20; higher acts first every round, ties go to the hero. */
export function rollInitiative(turn: Turn, rng: Rng): { turn: Turn; heroFirst: boolean } {
  const heroRoll = d20(rng);
  const enemyRoll = d20(rng);
  const heroFirst = heroRoll >= enemyRoll;
  const enemy = nameOf(turn.enemy);
  let next = say(turn, msg("battle.initiative", { hero: turn.character.name, heroRoll, enemy, enemyRoll }));
  next = show(next, msg("battle.first", { name: heroFirst ? turn.character.name : enemy }));
  return { turn: next, heroFirst };
}

/** A full round in initiative order: the hero's move and the enemy's attack. */
export function playRound(state: GameState, turn: Turn, heroFirst: boolean, move: HeroMove, rng: Rng): StepResult {
  let t = turn;
  if (!heroFirst) t = enemyStrike(t, rng);
  if (bothAlive(t)) t = move(t, rng);
  if (heroFirst && !t.escaped && bothAlive(t)) t = enemyStrike(t, rng);
  return resolve(state, t, heroFirst);
}

/** Ends the step: escape, victory, defeat, or the battle goes on. */
export function resolve(state: GameState, t: Turn, heroFirst: boolean): StepResult {
  const log = appendLog(state.log, ...t.log);
  if (t.escaped) return { state: { ...state, character: t.character, phase: { kind: "explore" }, log }, messages: t.messages };
  if (t.enemy.hp <= 0) return victory(state, t.character, t.enemy, t.messages, log);
  if (t.character.hp <= 0) return defeat(state, t.character, t.enemy, t.messages, log);
  return {
    state: { ...state, character: t.character, phase: { kind: "battle", enemy: t.enemy, heroFirst }, log },
    messages: t.messages,
  };
}

/** XP and gold, records the enemy. No healing: rest for that (roadmap step 2). */
export function victory(
  state: GameState,
  c: Character,
  enemy: Enemy,
  messages: Message[],
  log: Message[],
): StepResult {
  const oldLevel = c.level;
  const leveled = gainXp(c, enemy.xpReward);
  const character = addDefeated({ ...leveled, gold: leveled.gold + enemy.goldReward }, enemy.id);

  const enemyName = nameOf(enemy);
  const result = [
    msg("battle.victory", { enemy: enemyName }, "good"),
    msg("battle.rewards", { xp: enemy.xpReward, gold: enemy.goldReward }, "good"),
  ];
  if (character.level > oldLevel) result.push(msg("battle.levelUp", { level: character.level }, "good"));

  return {
    state: {
      ...state,
      character,
      phase: { kind: "explore" },
      log: appendLog(
        log,
        msg("log.victory", { hero: c.name, enemy: enemyName, xp: enemy.xpReward, gold: enemy.goldReward }),
      ),
    },
    messages: [...messages, ...result],
  };
}

/** Wake up at the respawn room (last camp, else START_ROOM) fully healed but lose DEFEAT_GOLD_LOSS of the gold, then back to exploring. */
export function defeat(
  state: GameState,
  c: Character,
  enemy: Enemy,
  messages: Message[],
  log: Message[],
): StepResult {
  const lost = Math.floor(c.gold * DEFEAT_GOLD_LOSS);
  const character = { ...c, hp: maxHp(c.stats, c.level), gold: c.gold - lost };
  const enemyName = nameOf(enemy);
  const penalty = lost > 0 ? [msg("battle.goldLost", { gold: lost, total: character.gold }, "bad")] : [];
  return {
    state: {
      ...state,
      character,
      phase: { kind: "explore" },
      room: state.respawn,
      log: appendLog(log, msg("log.defeat", { hero: c.name, enemy: enemyName, gold: lost })),
    },
    messages: [
      ...messages,
      msg("battle.defeat.1", { enemy: enemyName }, "bad"),
      msg("battle.defeat.2", { room: ref("room", state.respawn) }, "bad"),
      ...penalty,
    ],
  };
}
