import { addDefeated, gainXp, heal, rollDamage, takeDamage } from "../character";
import { CRIT_MULTIPLIER, CRIT_ROLL, DEFEAT_GOLD_LOSS, DODGE_TARGET, FUMBLE_ROLL, SPELLS, type SpellKey } from "../data";
import { d20, formatDice, rollDice } from "../dice";
import { appendLog } from "../log";
import { line, msg, nameOf, namesOf, ref } from "../messages";
import type { Rng } from "../rng";
import { spellDice } from "../spells";
import { maxHp, maxMp, totalDefense } from "../stats";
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
 * One attack with dice: d20 → 1 miss, 20 (or the weapon's `crit`) critical (weapon dice ×2, can't be dodged), otherwise the
 * target may dodge with d20 + DEF ≥ DODGE_TARGET, else a normal hit. Damage = ATK + weapon dice.
 */
export function strike<T extends Fighter>(attacker: Fighter, target: T, rng: Rng): { target: T; message: Message } {
  const names = { attacker: nameOf(attacker), target: nameOf(target) };
  const attack = { roll: d20(rng), fumble: FUMBLE_ROLL, crit: attacker.weapon.crit ?? CRIT_ROLL };
  if (attack.roll === FUMBLE_ROLL) return { target, message: msg("battle.miss", { attacker: names.attacker, ...attack }, "warn") };

  const dice = formatDice(attacker.weapon.damage);

  if (attack.roll >= attack.crit) {
    const { damage, weaponRoll } = rollDamage(attacker, rng, CRIT_MULTIPLIER);
    const message = msg("battle.crit", { ...names, damage, ...attack, dice, diceRoll: weaponRoll }, "warn");
    return { target: takeDamage(target, damage), message };
  }

  const dodge = { dodgeRoll: d20(rng), defense: totalDefense(target), dodgeTarget: DODGE_TARGET };
  if (dodge.dodgeRoll + dodge.defense >= DODGE_TARGET) {
    return { target, message: msg("battle.dodge", { ...names, ...attack, ...dodge }, "warn") };
  }

  const { damage, weaponRoll } = rollDamage(attacker, rng);
  const message = msg("battle.hit", { ...names, damage, ...attack, ...dodge, dice, diceRoll: weaponRoll });
  return { target: takeDamage(target, damage), message };
}

/** Enemies still standing. */
export const alive = (enemies: readonly Enemy[]): Enemy[] => enemies.filter((e) => e.hp > 0);

/** The hero attacks the enemy at `index`. */
export function heroStrike(turn: Turn, index: number, rng: Rng): Turn {
  const enemy = turn.enemies[index];
  if (!enemy) return turn;
  const r = strike(turn.character, enemy, rng);
  const next = say({ ...turn, enemies: turn.enemies.map((e, i) => (i === index ? r.target : e)) }, r.message);
  return r.target.hp > 0 ? next : show(next, msg("battle.victory", { enemy: nameOf(enemy) }, "good"));
}

/** Pays the MP and rolls the spell: heals the hero, or hits the enemy at `index` or every enemy standing (one roll each). */
export function castSpell(turn: Turn, key: SpellKey, index: number, rng: Rng): Turn {
  const { cost, target } = SPELLS[key];
  const caster = { ...turn.character, mp: turn.character.mp - cost };
  const power = spellDice(caster, key);
  const dice = formatDice(power);
  const spell = ref("spell", key);

  if (target === "self") {
    const diceRoll = rollDice(rng, power);
    const character = heal(caster, diceRoll);
    const hp = character.hp - caster.hp;
    return say({ ...turn, character }, msg("battle.spell.heal", { hero: caster.name, spell, hp, dice, diceRoll }, "good"));
  }

  return turn.enemies.reduce<Turn>((t, enemy, i) => {
    if (enemy.hp <= 0 || (target === "enemy" && i !== index)) return t;
    const damage = rollDice(rng, power);
    const hit = takeDamage(enemy, damage);
    const message = msg("battle.spell.hit", { attacker: caster.name, target: nameOf(enemy), spell, damage, dice, diceRoll: damage });
    const next = say({ ...t, enemies: t.enemies.map((e, j) => (j === i ? hit : e)) }, message);
    return hit.hp > 0 ? next : show(next, msg("battle.victory", { enemy: nameOf(enemy) }, "good"));
  }, { ...turn, character: caster });
}

/** The enemy at `index` attacks the hero. */
export function enemyStrike(turn: Turn, index: number, rng: Rng): Turn {
  const enemy = turn.enemies[index];
  if (!enemy) return turn;
  const r = strike(enemy, turn.character, rng);
  return say({ ...turn, character: r.target }, r.message);
}

/** Every enemy standing attacks, in order, until the hero falls. */
export function enemiesStrike(turn: Turn, rng: Rng): Turn {
  return turn.enemies.reduce((t, e, i) => (e.hp > 0 && t.character.hp > 0 ? enemyStrike(t, i, rng) : t), turn);
}

const goesOn = (t: Turn) => t.character.hp > 0 && alive(t.enemies).length > 0;

/** The hero and the enemies (one roll for the group) roll d20; higher acts first every round, ties go to the hero. */
export function rollInitiative(turn: Turn, rng: Rng): { turn: Turn; heroFirst: boolean } {
  const heroRoll = d20(rng);
  const enemyRoll = d20(rng);
  const heroFirst = heroRoll >= enemyRoll;
  const enemy = namesOf(turn.enemies);
  let next = say(turn, msg("battle.initiative", { hero: turn.character.name, heroRoll, enemy, enemyRoll }));
  const first = heroFirst ? turn.character.name : enemy;
  next = show(next, Array.isArray(first) ? line("battle.first.group") : msg("battle.first", { name: first }));
  return { turn: next, heroFirst };
}

/** A full round in initiative order: the hero's move and the attack of every enemy standing. */
export function playRound(state: GameState, turn: Turn, heroFirst: boolean, move: HeroMove, rng: Rng): StepResult {
  let t = turn;
  if (!heroFirst) t = enemiesStrike(t, rng);
  if (goesOn(t)) t = move(t, rng);
  if (heroFirst && !t.escaped && goesOn(t)) t = enemiesStrike(t, rng);
  return resolve(state, t, heroFirst);
}

/** Ends the step: escape, victory, defeat, or the battle goes on. */
export function resolve(state: GameState, t: Turn, heroFirst: boolean): StepResult {
  const log = appendLog(state.log, ...t.log);
  if (t.escaped) return { state: { ...state, character: t.character, phase: { kind: "explore" }, log }, messages: t.messages };
  if (alive(t.enemies).length === 0) return victory(state, t.character, t.enemies, t.messages, log);
  if (t.character.hp <= 0) return defeat(state, t.character, alive(t.enemies), t.messages, log);
  return {
    state: { ...state, character: t.character, phase: { kind: "battle", enemies: t.enemies, heroFirst }, log },
    messages: t.messages,
  };
}

/** XP and gold of the whole group, records the enemies. No healing: rest for that (roadmap step 2). */
export function victory(
  state: GameState,
  c: Character,
  enemies: Enemy[],
  messages: Message[],
  log: Message[],
): StepResult {
  const oldLevel = c.level;
  const xp = enemies.reduce((sum, e) => sum + e.xpReward, 0);
  const gold = enemies.reduce((sum, e) => sum + e.goldReward, 0);
  const leveled = gainXp(c, xp);
  const character = enemies.reduce((h, e) => addDefeated(h, e.id), { ...leveled, gold: leveled.gold + gold });

  const result = [
    msg("battle.rewards", { xp, gold }, "good"),
  ];
  if (character.level > oldLevel) result.push(msg("battle.levelUp", { level: character.level }, "good"));

  return {
    state: {
      ...state,
      character,
      phase: { kind: "explore" },
      log: appendLog(
        log,
        msg("log.victory", { hero: c.name, enemy: namesOf(enemies), xp, gold }),
      ),
    },
    messages: [...messages, ...result],
  };
}

/** `enemies`: the ones still standing. Wake up at the respawn room (last camp, else START_ROOM) with full HP and MP but lose DEFEAT_GOLD_LOSS of the gold, then back to exploring. */
export function defeat(
  state: GameState,
  c: Character,
  enemies: Enemy[],
  messages: Message[],
  log: Message[],
): StepResult {
  const lost = Math.floor(c.gold * DEFEAT_GOLD_LOSS);
  const character = { ...c, hp: maxHp(c.stats, c.level), mp: maxMp(c.stats, c.level), gold: c.gold - lost };
  const names = namesOf(enemies);
  const penalty = lost > 0 ? [msg("battle.goldLost", { gold: lost, total: character.gold }, "bad")] : [];
  return {
    state: {
      ...state,
      character,
      phase: { kind: "explore" },
      room: state.respawn,
      log: appendLog(log, msg("log.defeat", { hero: c.name, enemy: names, gold: lost })),
    },
    messages: [
      ...messages,
      Array.isArray(names) ? line("battle.defeat.group", "bad") : msg("battle.defeat.1", { enemy: names }, "bad"),
      msg("battle.defeat.2", { room: ref("room", state.respawn) }, "bad"),
      ...penalty,
    ],
  };
}
