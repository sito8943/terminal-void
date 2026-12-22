import { addDefeated, gainXp, heal, rollDamage, takeDamage } from "../character";
import { CRIT_MULTIPLIER, CRIT_ROLL, DEFEAT_GOLD_LOSS, DODGE_TARGET, FUMBLE_ROLL, HIDE_DEFENSE, SHIELD_DEFENSE, SLEEP_TARGET, SLEEP_TURNS, SPELLS, SURGE_DAMAGE, VOLLEY_DAMAGE, type SkillKey, type SpellKey } from "../data";
import { d20, formatDice, rollDice } from "../dice";
import { appendLog } from "../log";
import { line, msg, nameOf, namesOf, ref } from "../messages";
import { pick, type Rng } from "../rng";
import { skillDice } from "../skills";
import { spellDice, spellsOf } from "../spells";
import { maxHp, maxMp, totalDefense } from "../stats";
import type { StepResult } from "../step/types";
import type { Character, Enemy, GameState, Message, Spell } from "../types";
import type { Fighter, HeroMove, HeroStrikeOptions, StrikeBonus, Turn } from "./types";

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
export function strike<T extends Fighter>(attacker: Fighter, target: T, rng: Rng, bonus: StrikeBonus = {}): { target: T; message: Message } {
  const { share = 1 } = bonus;
  const names = { attacker: nameOf(attacker), target: nameOf(target) };
  const attack = { roll: d20(rng), fumble: FUMBLE_ROLL, crit: bonus.crit ?? attacker.weapon.crit ?? CRIT_ROLL };
  if (attack.roll === FUMBLE_ROLL) return { target, message: msg("battle.miss", { attacker: names.attacker, ...attack }, "warn") };

  const dice = formatDice(attacker.weapon.damage);

  if (attack.roll >= attack.crit) {
    const { damage: full, weaponRoll } = rollDamage(attacker, rng, CRIT_MULTIPLIER);
    const damage = Math.round(full * share);
    const message = msg("battle.crit", { ...names, damage, ...attack, dice, diceRoll: weaponRoll }, "warn");
    return { target: takeDamage(target, damage), message };
  }

  const dodge = { dodgeRoll: d20(rng), defense: totalDefense(target) + (bonus.defense ?? 0), dodgeTarget: DODGE_TARGET };
  if (dodge.dodgeRoll + dodge.defense >= DODGE_TARGET) {
    return { target, message: msg("battle.dodge", { ...names, ...attack, ...dodge }, "warn") };
  }

  const { damage: full, weaponRoll } = rollDamage(attacker, rng);
  const damage = Math.round(full * share);
  const message = msg("battle.hit", { ...names, damage, ...attack, ...dodge, dice, diceRoll: weaponRoll });
  return { target: takeDamage(target, damage), message };
}

/** Enemies still standing. */
export const alive = (enemies: readonly Enemy[]): Enemy[] => enemies.filter((e) => e.hp > 0);

/** Position of the first enemy standing (-1 if none). */
export const firstAlive = (enemies: readonly Enemy[]): number => enemies.findIndex((e) => e.hp > 0);

/** Puts the enemy at `index` in its new state after a hit, waking it up if it was asleep. */
function hurtEnemy(turn: Turn, index: number, hurt: Enemy): Turn {
  const enemies = turn.enemies.map((e, i) => (i === index ? hurt : e));
  if (!turn.effects.asleep[index]) return { ...turn, enemies };
  const woken = { ...turn, enemies, effects: { ...turn.effects, asleep: { ...turn.effects.asleep, [index]: 0 } } };
  return hurt.hp > 0 ? say(woken, msg("battle.wakes", { enemy: nameOf(hurt) })) : woken;
}

/** Damage a skill adds to a strike that landed. */
function extraDamage(turn: Turn, index: number, key: SkillKey, rng: Rng): Turn {
  const enemy = turn.enemies[index];
  const power = skillDice(turn.character, key);
  if (!enemy || enemy.hp <= 0 || !power) return turn;
  const damage = rollDice(rng, power);
  const params = { skill: ref("skill", key), target: nameOf(enemy), damage, dice: formatDice(power), diceRoll: damage };
  return hurtEnemy(say(turn, msg("battle.skill.extra", params)), index, takeDamage(enemy, damage));
}

/** The hero attacks the enemy at `index`. From hiding it can only miss or crit. */
export function heroStrike(turn: Turn, index: number, rng: Rng, { sneak = false, share = 1 }: HeroStrikeOptions = {}): Turn {
  const enemy = turn.enemies[index];
  if (!enemy) return turn;
  const r = strike(turn.character, enemy, rng, { share, ...(turn.effects.hidden && { crit: FUMBLE_ROLL + 1 }) });
  let next = say(turn, r.message);
  if (r.target.hp < enemy.hp) {
    next = hurtEnemy(next, index, r.target);
    if (sneak) next = extraDamage(next, index, "sneak_attack", rng);
    if (turn.effects.marked === index) next = extraDamage(next, index, "hunters_mark", rng);
  }
  return (next.enemies[index]?.hp ?? 0) > 0 ? next : show(next, msg("battle.victory", { enemy: nameOf(enemy) }, "good"));
}

/** Runs a skill the hero can use (see skillError) and counts the use. */
export function skillMove(turn: Turn, key: SkillKey, index: number, rng: Rng): Turn {
  const used = { ...turn.effects.used, [key]: (turn.effects.used[key] ?? 0) + 1 };
  const t: Turn = { ...turn, effects: { ...turn.effects, used } };
  const hero = t.character.name;
  const skill = ref("skill", key);
  const announce = (): Turn => say(t, msg("battle.skill.use", { hero, skill }, "good"));

  switch (key) {
    case "second_wind": {
      const power = skillDice(t.character, key);
      if (!power) return t;
      const diceRoll = rollDice(rng, power);
      const character = heal(t.character, diceRoll);
      const hp = character.hp - t.character.hp;
      return say({ ...t, character }, msg("battle.skill.heal", { hero, skill, hp, dice: formatDice(power), diceRoll }, "good"));
    }
    case "action_surge": {
      const first = heroStrike(announce(), index, rng);
      const next = (first.enemies[index]?.hp ?? 0) > 0 ? index : firstAlive(first.enemies);
      return next < 0 ? first : heroStrike(first, next, rng, { share: SURGE_DAMAGE });
    }
    case "hunters_mark": {
      const enemy = t.enemies[index];
      if (!enemy) return t;
      const marked = { ...t, effects: { ...t.effects, marked: index } };
      return say(marked, msg("battle.skill.mark", { hero, target: nameOf(enemy) }, "good"));
    }
    case "volley":
      return t.enemies.reduce((acc, e, i) => (e.hp > 0 ? heroStrike(acc, i, rng, { share: VOLLEY_DAMAGE }) : acc), announce());
    case "sneak_attack":
      return heroStrike(announce(), index, rng, { sneak: true });
    case "hide":
      return say({ ...t, effects: { ...t.effects, hidden: true } }, msg("battle.skill.hide", { hero }, "good"));
  }
}

/** One hit of a damage spell on the enemy at `index` (nothing if it already fell). */
function spellHit(turn: Turn, key: SpellKey, index: number, rng: Rng): Turn {
  const enemy = turn.enemies[index];
  const power = spellDice(turn.character, key);
  const { fire }: Spell = SPELLS[key];
  if (!enemy || enemy.hp <= 0 || !power) return turn;
  const damage = rollDice(rng, power);
  const hurt = takeDamage(enemy, damage);
  const params = { attacker: turn.character.name, target: nameOf(enemy), spell: ref("spell", key), damage, dice: formatDice(power), diceRoll: damage };
  let next = hurtEnemy(say(turn, msg("battle.spell.hit", params)), index, hurt);
  if (fire && enemy.regenerates) next = { ...next, effects: { ...next.effects, burned: { ...next.effects.burned, [index]: true } } };
  return hurt.hp > 0 ? next : show(next, msg("battle.victory", { enemy: nameOf(enemy) }, "good"));
}

/** Positions of the enemies standing; `awake` leaves out the sleeping ones unless all of them sleep. */
function standing(turn: Turn, awake = false): number[] {
  const up = turn.enemies.flatMap((e, i) => (e.hp > 0 ? [i] : []));
  const alert = up.filter((i) => !turn.effects.asleep[i]);
  return awake && alert.length > 0 ? alert : up;
}

/** Pays the MP and runs a spell the hero can cast (see spellError). */
export function castSpell(turn: Turn, key: SpellKey, index: number, rng: Rng): Turn {
  const { cost, hits = 1, maxTargets, target }: Spell = SPELLS[key];
  const t: Turn = { ...turn, character: { ...turn.character, mp: turn.character.mp - cost } };
  const hero = t.character.name;

  switch (key) {
    case "shield":
      return say({ ...t, effects: { ...t.effects, shielded: true } }, msg("battle.spell.shield", { hero, defense: SHIELD_DEFENSE }, "good"));
    case "sleep": {
      const enemy = t.enemies[index];
      if (!enemy) return t;
      const check = { target: nameOf(enemy), roll: d20(rng), needed: SLEEP_TARGET };
      if (check.roll < SLEEP_TARGET) return say(t, msg("battle.spell.resist", check, "warn"));
      const asleep = { ...t.effects.asleep, [index]: SLEEP_TURNS };
      return say({ ...t, effects: { ...t.effects, asleep } }, msg("battle.spell.sleep", { hero, ...check }, "good"));
    }
    case "mend": {
      const power = spellDice(t.character, key);
      if (!power) return t;
      const diceRoll = rollDice(rng, power);
      const character = heal(t.character, diceRoll);
      const params = { hero, spell: ref("spell", key), hp: character.hp - t.character.hp, dice: formatDice(power), diceRoll };
      return say({ ...t, character }, msg("battle.spell.heal", params, "good"));
    }
  }

  if (target === "enemy") return spellHit(t, key, index, rng);
  if (target === "enemies") return standing(t).slice(0, maxTargets).reduce((acc, i) => spellHit(acc, key, i, rng), t);
  let next = t;
  for (let n = 0; n < hits && alive(next.enemies).length > 0; n++) next = spellHit(next, key, pick(rng, standing(next, true)), rng);
  return next;
}

/** The enemy at `index` attacks the hero. */
export function enemyStrike(turn: Turn, index: number, rng: Rng): Turn {
  const enemy = turn.enemies[index];
  if (!enemy) return turn;
  const r = strike(enemy, turn.character, rng, {
    defense: (turn.effects.hidden ? HIDE_DEFENSE : 0) + (turn.effects.shielded ? SHIELD_DEFENSE : 0),
  });
  return say({ ...turn, character: r.target }, r.message);
}

/** Enemies that regenerate recover some HP before acting, unless fire hit them since their last turn. */
function regenerate(turn: Turn, index: number): Turn {
  const enemy = turn.enemies[index];
  if (!enemy?.regenerates) return turn;
  if (turn.effects.burned[index]) {
    const effects = { ...turn.effects, burned: { ...turn.effects.burned, [index]: false } };
    return say({ ...turn, effects }, msg("battle.burned", { enemy: nameOf(enemy) }, "good"));
  }
  const healed = heal(enemy, Math.round(maxHp(enemy.stats, enemy.level) * enemy.regenerates));
  const hp = healed.hp - enemy.hp;
  if (hp <= 0) return turn;
  const enemies = turn.enemies.map((e, i) => (i === index ? healed : e));
  return say({ ...turn, enemies }, msg("battle.regenerates", { enemy: nameOf(enemy), hp }, "warn"));
}

/** The enemy at `index` takes its turn: regenerates, then sleeps on or attacks. */
function enemyTurn(before: Turn, index: number, rng: Rng): Turn {
  const turn = regenerate(before, index);
  const enemy = turn.enemies[index];
  const left = turn.effects.asleep[index] ?? 0;
  if (!enemy || left <= 0) return enemyStrike(turn, index, rng);
  const asleep = { ...turn.effects.asleep, [index]: left - 1 };
  return say({ ...turn, effects: { ...turn.effects, asleep } }, msg("battle.asleep", { enemy: nameOf(enemy) }));
}

/** Every enemy standing takes its turn, in order, until the hero falls. */
export function enemiesStrike(turn: Turn, rng: Rng): Turn {
  return turn.enemies.reduce((t, e, i) => (e.hp > 0 && t.character.hp > 0 ? enemyTurn(t, i, rng) : t), turn);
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
  if (goesOn(t)) {
    const wasHidden = t.effects.hidden;
    t = move(t, rng);
    if (wasHidden) t = { ...t, effects: { ...t.effects, hidden: false } };
  }
  if (heroFirst && !t.escaped && goesOn(t)) t = enemiesStrike(t, rng);
  if (t.effects.shielded) t = { ...t, effects: { ...t.effects, shielded: false } };
  return resolve(state, t, heroFirst);
}

/** Ends the step: escape, victory, defeat, or the battle goes on. */
export function resolve(state: GameState, t: Turn, heroFirst: boolean): StepResult {
  const log = appendLog(state.log, ...t.log);
  if (t.escaped) return { state: { ...state, character: t.character, phase: { kind: "explore" }, log }, messages: t.messages };
  if (alive(t.enemies).length === 0) return victory(state, t.character, t.enemies, t.messages, log);
  if (t.character.hp <= 0) return defeat(state, t.character, alive(t.enemies), t.messages, log);
  return {
    state: { ...state, character: t.character, phase: { kind: "battle", enemies: t.enemies, heroFirst, effects: t.effects }, log },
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

  const result: Message[] = [
    msg("battle.rewards", { xp, gold }, "good"),
  ];
  if (character.level > oldLevel) result.push(msg("battle.levelUp", { level: character.level }, "good"));
  const known = spellsOf(c);
  for (const key of spellsOf(character)) {
    if (!known.includes(key)) result.push(msg("battle.spell.learned", { spell: ref("spell", key) }, "good"));
  }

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
