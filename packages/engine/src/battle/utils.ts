import { addDefeated, gainXp, heal, rollDamage, takeDamage, winLegendary } from "../character";
import {
  BOSS_CHARGE_DAMAGE, BOSS_SUMMON_BELOW, BOSS_SUMMON_HP, BOSS_SUMMON_LEVEL, BOSS_SUMMONS, CLEAVE_DAMAGE, CRIT_MULTIPLIER, CRIT_ROLL, DEFEAT_GOLD_LOSS, DODGE_TARGET, FUMBLE_ROLL, GUARD_DAMAGE, HIDE_DEFENSE, RECKLESS_CRIT,
  RECKLESS_DEFENSE, ROOMS, SHIELD_DEFENSE, SKILLS, SLEEP_TARGET, SLEEP_TURNS, SPELLS, STUN_TARGET, SURGE_DAMAGE, VOLLEY_DAMAGE,
  type SkillKey, type SpellKey,
} from "../data";
import { d20, formatDice, rollDice } from "../dice";
import { appendLog } from "../log";
import { line, msg, nameOf, namesOf, ref } from "../messages";
import { pick, type Rng } from "../rng";
import { levelUpMessages } from "../progress";
import { skillDice, skillsOf } from "../skills";
import { spellDice } from "../spells";
import { maxHp, maxMp, totalDefense } from "../stats";
import type { StepResult } from "../step/types";
import type { Character, Enemy, GameState, Message, Spell } from "../types";
import { isCharged } from "./boss";
import { createGroup } from "./group";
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
export function heroStrike(turn: Turn, index: number, rng: Rng, { extra, crit, share = 1 }: HeroStrikeOptions = {}): Turn {
  const enemy = turn.enemies[index];
  if (!enemy) return turn;
  const r = strike(turn.character, enemy, rng, { share, crit: turn.effects.hidden ? FUMBLE_ROLL + 1 : crit });
  let next = say(turn, r.message);
  if (r.target.hp < enemy.hp) {
    next = hurtEnemy(next, index, r.target);
    if (extra) next = extraDamage(next, index, extra, rng);
    if (turn.effects.marked === index) next = extraDamage(next, index, "hunters_mark", rng);
  }
  return (next.enemies[index]?.hp ?? 0) > 0 ? next : show(next, msg("battle.victory", { enemy: nameOf(enemy) }, "good"));
}

/** The hero strikes another enemy standing after the one at `index`, if there is one. */
function strikeAnother(turn: Turn, index: number, rng: Rng, options?: HeroStrikeOptions): Turn {
  const next = turn.enemies.findIndex((e, i) => i !== index && e.hp > 0);
  return next < 0 ? turn : heroStrike(turn, next, rng, options);
}

/** The hero strikes the enemy at `index` again, or the next one if it fell. */
function strikeAgain(turn: Turn, index: number, rng: Rng, options?: HeroStrikeOptions): Turn {
  return (turn.enemies[index]?.hp ?? 0) > 0 ? heroStrike(turn, index, rng, options) : strikeAnother(turn, index, rng, options);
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
    case "action_surge":
      return strikeAgain(heroStrike(announce(), index, rng), index, rng, { share: SURGE_DAMAGE });
    case "cleave":
      return strikeAnother(heroStrike(announce(), index, rng), index, rng, { share: CLEAVE_DAMAGE });
    case "reckless_attack": {
      const hit = heroStrike(announce(), index, rng, { crit: Math.min(RECKLESS_CRIT, t.character.weapon.crit ?? CRIT_ROLL) });
      return { ...hit, effects: { ...hit.effects, reckless: true } };
    }
    case "indomitable": // passive: see enemyStrike
      return turn;
    case "colossus_slayer":
      return heroStrike(announce(), index, rng, { extra: key });
    case "horde_breaker":
      return strikeAnother(heroStrike(announce(), index, rng), index, rng);
    case "multiattack":
      return strikeAgain(heroStrike(announce(), index, rng), index, rng);
    case "cunning_strike": {
      const before = t.enemies[index]?.hp ?? 0;
      const hit = heroStrike(announce(), index, rng);
      const enemy = hit.enemies[index];
      if (!enemy || enemy.hp <= 0 || enemy.hp >= before) return hit;
      if (enemy.boss) return say(hit, msg("boss.unshaken", { enemy: nameOf(enemy) }, "warn"));
      const check = { target: nameOf(enemy), roll: d20(rng), needed: STUN_TARGET };
      if (check.roll < STUN_TARGET) return say(hit, msg("battle.skill.stunFail", check, "warn"));
      const stunned = { ...hit.effects.stunned, [index]: true };
      return say({ ...hit, effects: { ...hit.effects, stunned } }, msg("battle.skill.stun", check, "good"));
    }
    case "uncanny_dodge":
      return say({ ...t, effects: { ...t.effects, guarded: true } }, msg("battle.skill.guard", { hero }, "good"));
    case "evasion":
      return say({ ...t, effects: { ...t.effects, evading: true } }, msg("battle.skill.evade", { hero }, "good"));
    case "hunters_mark": {
      const enemy = t.enemies[index];
      if (!enemy) return t;
      const marked = { ...t, effects: { ...t.effects, marked: index } };
      return say(marked, msg("battle.skill.mark", { hero, target: nameOf(enemy) }, "good"));
    }
    case "volley":
      return t.enemies.reduce((acc, e, i) => (e.hp > 0 ? heroStrike(acc, i, rng, { share: VOLLEY_DAMAGE }) : acc), announce());
    case "sneak_attack":
      return heroStrike(announce(), index, rng, { extra: key });
    case "hide":
      return say({ ...t, effects: { ...t.effects, hidden: true } }, msg("battle.skill.hide", { hero }, "good"));
  }
}

/** One hit of a damage spell on the enemy at `index` (nothing if it already fell). */
function spellHit(turn: Turn, key: SpellKey, index: number, rng: Rng): Turn {
  const enemy = turn.enemies[index];
  const power = spellDice(turn.character, key);
  const { fire, drain }: Spell = SPELLS[key];
  if (!enemy || enemy.hp <= 0 || !power) return turn;
  const damage = rollDice(rng, power);
  const hurt = takeDamage(enemy, damage);
  const params = { attacker: turn.character.name, target: nameOf(enemy), spell: ref("spell", key), damage, dice: formatDice(power), diceRoll: damage };
  let next = hurtEnemy(say(turn, msg("battle.spell.hit", params)), index, hurt);
  if (drain) {
    const character = heal(next.character, Math.round((enemy.hp - hurt.hp) * drain));
    const hp = character.hp - next.character.hp;
    if (hp > 0) next = say({ ...next, character }, msg("battle.spell.drain", { hero: character.name, hp }, "good"));
  }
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

/** The enemy at `index` attacks the hero, for `power` times its damage. */
export function enemyStrike(turn: Turn, index: number, rng: Rng, power = 1): Turn {
  const enemy = turn.enemies[index];
  if (!enemy) return turn;
  const { hidden, shielded, reckless, guarded, evading, used } = turn.effects;
  const hero = turn.character.name;
  if (evading) return say(turn, msg("battle.skill.evaded", { hero, attacker: nameOf(enemy) }, "good"));
  const r = strike(enemy, turn.character, rng, {
    defense: (hidden ? HIDE_DEFENSE : 0) + (shielded ? SHIELD_DEFENSE : 0) + (reckless ? RECKLESS_DEFENSE : 0),
    share: guarded ? GUARD_DAMAGE * power : power,
  });
  const next = say({ ...turn, character: r.target }, r.message);
  const endures = skillsOf(turn.character).includes("indomitable") && (used.indomitable ?? 0) < SKILLS.indomitable.uses;
  if (r.target.hp > 0 || !endures) return next;
  const effects = { ...next.effects, used: { ...used, indomitable: (used.indomitable ?? 0) + 1 } };
  return say({ ...next, character: { ...r.target, hp: 1 }, effects }, msg("battle.skill.endure", { hero }, "good"));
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

/** The boss raises the dead once when it is badly hurt; otherwise it attacks twice, gathers power, and strikes harder. */
function bossTurn(turn: Turn, index: number, boss: Enemy, rng: Rng): Turn {
  const enemy = nameOf(boss);
  if (!turn.effects.raised && boss.hp <= maxHp(boss.stats, boss.level) * BOSS_SUMMON_BELOW) {
    const dead = createGroup(BOSS_SUMMONS, BOSS_SUMMON_LEVEL, BOSS_SUMMON_HP);
    const raised = { ...turn, enemies: [...turn.enemies, ...dead], effects: { ...turn.effects, raised: true } };
    return say(raised, msg("boss.raises", { enemy, enemies: dead.map(nameOf) }, "bad"));
  }
  const charged = isCharged(turn.effects);
  const next = { ...turn, effects: { ...turn.effects, bossTurns: turn.effects.bossTurns + 1 } };
  if (charged) return enemyStrike(say(next, msg("boss.powerWord", { enemy }, "bad")), index, rng, BOSS_CHARGE_DAMAGE);
  return isCharged(next.effects) ? say(next, msg("boss.charges", { enemy }, "warn")) : enemyStrike(next, index, rng);
}

/** The enemy at `index` takes its turn: regenerates, then sleeps on, loses the turn or attacks. */
function enemyTurn(before: Turn, index: number, rng: Rng): Turn {
  const turn = regenerate(before, index);
  const enemy = turn.enemies[index];
  const left = turn.effects.asleep[index] ?? 0;
  if (enemy && turn.effects.stunned[index]) {
    const effects = { ...turn.effects, stunned: { ...turn.effects.stunned, [index]: false } };
    return say({ ...turn, effects }, msg("battle.stunned", { enemy: nameOf(enemy) }, "good"));
  }
  if (enemy?.boss) return bossTurn(turn, index, enemy, rng);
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
    if (t.effects.reckless) t = { ...t, effects: { ...t.effects, reckless: false } };
    t = move(t, rng);
    if (wasHidden) t = { ...t, effects: { ...t.effects, hidden: false } };
  }
  if (heroFirst && !t.escaped && goesOn(t)) t = enemiesStrike(t, rng);
  t = { ...t, effects: { ...t.effects, shielded: false, guarded: false, evading: false } };
  return resolve(state, t, heroFirst);
}

/** Ends the step: escape, victory, defeat, or the battle goes on. */
export function resolve(state: GameState, t: Turn, heroFirst: boolean): StepResult {
  const log = appendLog(state.log, ...t.log);
  if (t.escaped) {
    // Nobody stays in the boss's room without defeating it: the hero runs back out.
    const room = t.enemies.some((e) => e.boss) ? (ROOMS[state.room].exits[0] ?? state.room) : state.room;
    const back = room === state.room ? [] : [msg("move.room", { room: ref("room", room) }, "story")];
    return { state: { ...state, character: t.character, phase: { kind: "explore" }, room, log }, messages: [...t.messages, ...back] };
  }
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
  const xp = enemies.reduce((sum, e) => sum + e.xpReward, 0);
  const gold = enemies.reduce((sum, e) => sum + e.goldReward, 0);
  const leveled = gainXp(c, xp);
  const winner = enemies.reduce((h, e) => addDefeated(h, e.id), { ...leveled, gold: leveled.gold + gold });
  const boss = enemies.some((e) => e.boss);
  const prize = boss ? winLegendary(winner) : null;
  const character = prize?.character ?? winner;

  const result: Message[] = [
    msg("battle.rewards", { xp, gold }, "good"),
    ...levelUpMessages(c, character),
    ...(prize ? [msg("boss.loot", { weapon: ref("weapon", prize.weapon.id) }, "good")] : []),
    ...(boss ? [line("boss.ending.1", "story"), line("boss.ending.2", "story"), msg("boss.ending.3", { hero: c.name }, "story"), line("boss.title", "good"), line("boss.after", "story")] : []),
  ];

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
