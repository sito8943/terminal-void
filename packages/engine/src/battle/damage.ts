// Hurting enemies and the hero, and what the hero earns the moment an enemy falls.

import { addDefeated, gainXp, heal, takeDamage } from "../character";
import { defend, healingOf, typeAndGroup, type DamagePart, type Defended } from "../damage";
import { critDice, formatDice, rollDice } from "../dice";
import type { Source } from "../effects/types";
import { effectDice, healLimit, heroUser } from "../effects/utils";
import type { GameData } from "../game-data";
import { line, msg, nameOf, ref } from "../messages";
import { levelUpMessages } from "../progress";
import type { Rng } from "../rng";
import { knownEffects } from "../skills/utils";
import { maxHp } from "../stats";
import type { Dice, Enemy, Item, Message, MessageKey, MessageParams, Name, SaveKey, Tone } from "../types";
import { conditionDefenses, conditionSave, endByDamage, skillDc } from "./conditions";
import { collectDrops } from "./drops";
import type { Turn } from "./types";
import { say, show, withEffects } from "./utils";

const ENEMY_TONE: Record<Defended, Tone> = { weak: "good", resists: "warn", immune: "warn", absorbs: "bad" };
const HERO_TONE: Record<Defended, Tone> = { weak: "bad", resists: "good", immune: "good", absorbs: "good" };

/** The messages of damage, which can say how a defense changed it. */
type HitMessage = { [K in MessageKey]: "defense" extends keyof MessageParams[K] ? { key: K; params: MessageParams[K]; tone: Tone } : never }[MessageKey];

const isHit = (message: Message, rolled: number): message is HitMessage => "damage" in message.params && message.params.damage === rolled;

/** The hit line a defense belongs to: the last one, if it dealt this damage. */
const hitLine = (turn: Turn, rolled: number): HitMessage | undefined => {
  const last = turn.messages.at(-1);
  return last && isHit(last, rolled) ? last : undefined;
};

/**
 * Says how `target` took a hit of this damage type, when it wasn't plain damage: on the hit line itself, with the damage it really
 * took (so the text and the HP agree), or on a line of its own if there is no such line.
 */
function sayDefended(turn: Turn, target: Name, rolled: number, { damage, defended }: ReturnType<typeof defend>, tones: Record<Defended, Tone>, damageType?: string): Turn {
  if (!defended || !damageType) return turn;
  const hit = hitLine(turn, rolled);
  const type = ref("damageType", damageType);
  if (!hit) return say(turn, msg(`battle.${defended}`, { enemy: target, damageType: type, damage: Math.abs(damage) }, tones[defended]));
  const defense = { defense: defended, damageType: type, damage: Math.max(damage, 0), ...(damage < 0 && { healed: -damage }) };
  const amended = { ...hit, params: { ...hit.params, ...defense } } as HitMessage;
  const swap = (lines: readonly Message[]) => [...lines.slice(0, -1), amended];
  return { ...turn, messages: swap(turn.messages), log: turn.log.at(-1) === hit ? swap(turn.log) : turn.log };
}

/** How an extra part is rolled: twice its dice on a critical; `share` of it for a save's half or a softened blow. */
export interface PartRoll {
  crit?: boolean;
  share?: number;
  /** Taken off the parts, one after another, until it runs out (what a reaction like Deflect Attacks has left). */
  less?: number;
}

/**
 * The extra damage of a hit that landed on the hero or the enemy at an index: each part rolled and said, then taken against the
 * defenses of its own type. Nothing more once the target is down, and nothing from a part that is `against` other types of enemy.
 */
export function extraParts(game: GameData, before: Turn, who: "hero" | number, parts: readonly DamagePart[] | undefined, rng: Rng, { crit = false, share = 1, less = 0 }: PartRoll = {}): Turn {
  let off = less;
  const type = who === "hero" ? undefined : before.enemies[who]?.type;
  return (parts ?? []).reduce((turn, { damage: power, damageType, against }) => {
    const target = who === "hero" ? turn.character : turn.enemies[who];
    if (!target || target.hp <= 0 || (against && !(type !== undefined && against.includes(type)))) return turn;
    const dice = crit ? critDice(power) : power;
    const diceRoll = rollDice(rng, dice);
    const full = Math.floor(diceRoll * share);
    const damage = Math.max(full - off, 0);
    off = Math.max(off - full, 0);
    if (damage <= 0) return turn;
    const said = say(turn, msg("battle.extra", { target: nameOf(target), damage, damageType: ref("damageType", damageType), dice: formatDice(dice), diceRoll }, who === "hero" ? "bad" : "info"));
    return who === "hero" ? hurtHero(game, said, damage, damageType).turn : hurtEnemy(game, said, who, damage, rng, damageType);
  }, before);
}

/**
 * Takes HP from the enemy at `index` and wakes it up. If it falls, the hero is rewarded at once.
 * With a `damageType`, its defenses change the damage first (and say so), and a type in its `stoppedBy` stops its next regeneration.
 */
export function hurtEnemy(game: GameData, before: Turn, index: number, rolled: number, rng: Rng, damageType?: string): Turn {
  const enemy = before.enemies[index];
  if (!enemy || enemy.hp <= 0 || rolled <= 0) return before;
  const taken = defend(game, enemy, rolled, damageType, conditionDefenses(game, before.effects.conditions[index] ?? []));
  const { damage } = taken;
  let turn = sayDefended(before, nameOf(enemy), rolled, taken, ENEMY_TONE, damageType);
  if (damageType && enemy.regenerates && typeAndGroup(game, damageType).some((id) => enemy.stoppedBy?.includes(id))) turn = withEffects(turn, { burned: { ...turn.effects.burned, [index]: true } });
  if (damage < 0) return { ...turn, enemies: turn.enemies.map((e, i) => (i === index ? { ...e, hp: Math.min(e.hp - damage, e.maxHp) } : e)) };
  if (damage === 0) return turn;
  const hurt = { ...enemy, hp: Math.max(enemy.hp - damage, 0) };
  const next = { ...turn, enemies: turn.enemies.map((e, i) => (i === index ? hurt : e)) };
  if (hurt.hp <= 0) return reward(game, show(next, msg("battle.victory", { enemy: nameOf(enemy) }, "good")), enemy, rng);
  // Conditions that end when it is hurt (asleep) end.
  return endByDamage(game, next, index);
}

/** What a skill of the hero does to an enemy that fails its save. */
interface SaveHit {
  power: Dice;
  save: SaveKey;
  /** The stat of the hero it saves against. */
  dcStat: string;
  damageType?: string | undefined;
  /** A save leaves half of it, or nothing. */
  onSave?: "none" | undefined;
}

/** The enemy at `index` saves against a skill of the hero, or takes its damage. */
export function saveOrHurt(game: GameData, before: Turn, index: number, { power, save, dcStat, damageType, onSave }: SaveHit, rng: Rng): Turn {
  const enemy = before.enemies[index];
  if (!enemy || enemy.hp <= 0) return before;
  const target = nameOf(enemy);
  const { turn, check, saved } = conditionSave(game, before, index, save, skillDc(game, before.character, dcStat), rng);
  if (saved && onSave === "none") return say(turn, msg("battle.spell.saved", { target, ...check }, "warn"));
  const diceRoll = rollDice(rng, power);
  const full = Math.max(diceRoll, 0);
  const damage = saved ? Math.floor(full / 2) : full;
  const params = { target, damage, ...check, dice: formatDice(power), diceRoll };
  return hurtEnemy(game, say(turn, saved ? msg("battle.spell.half", params) : msg("battle.spell.burst", params)), index, damage, rng, damageType);
}

/**
 * Takes HP from the hero, after the defenses of their race and their conditions (and says so), and wakes them up. Temporary HP go
 * first. Returns the HP of their own they lost: 0 when they are immune or absorb it (then it heals them that much, up to their max HP).
 */
export function hurtHero(game: GameData, before: Turn, rolled: number, damageType?: string): { turn: Turn; lost: number } {
  const c = before.character;
  if (rolled <= 0) return { turn: before, lost: 0 };
  const taken = defend(game, c, rolled, damageType, conditionDefenses(game, before.effects.heroConditions));
  const { damage } = taken;
  const turn = sayDefended(before, c.name, rolled, taken, HERO_TONE, damageType);
  if (damage < 0) return { turn: { ...turn, character: { ...c, hp: Math.min(c.hp - damage, maxHp(game, c.stats, c.level)) } }, lost: 0 };
  const { tempHp = 0 } = turn.effects;
  const character = takeDamage(c, Math.max(damage - tempHp, 0));
  const hurt = { ...(tempHp > 0 ? withEffects(turn, { tempHp: Math.max(tempHp - damage, 0) }) : turn), character };
  const lost = c.hp - character.hp;
  if (damage === 0 || character.hp <= 0) return { turn: hurt, lost };
  return { turn: endByDamage(game, hurt, "hero"), lost };
}

/**
 * Heals the enemy at `index` by `amount` times the healing of its type, up to its max HP. Returns the HP it got back.
 * Healing that would hurt it (a negative `healing`) does nothing to enemies: they don't heal themselves to death.
 */
export function healEnemy(game: GameData, turn: Turn, index: number, amount: number): { turn: Turn; hp: number } {
  const enemy = turn.enemies[index];
  if (!enemy) return { turn, hp: 0 };
  const hp = Math.max(Math.min(Math.floor(amount * healingOf(game, enemy)), enemy.maxHp - enemy.hp), 0);
  if (hp === 0) return { turn, hp };
  return { turn: { ...turn, enemies: turn.enemies.map((e, i) => (i === index ? { ...e, hp: e.hp + hp } : e)) }, hp };
}

/** The weapon of a boss has its own words in the story. */
const dropMessage = (enemy: Enemy, { id, type }: Item): Message =>
  enemy.boss && type === "weapon" ? msg("boss.loot", { weapon: ref("item", id) }, "good") : msg("battle.drop", { enemy: nameOf(enemy), item: ref("item", id) }, "good");

/** Temporary HP for the hero: the most of what they have and what they get, as in D&D. */
export function gainTempHp(turn: Turn, skill: Source, hp: number): Turn {
  if (hp <= (turn.effects.tempHp ?? 0)) return turn;
  return say(withEffects(turn, { tempHp: hp }), msg("battle.skill.tempHp", { hero: turn.character.name, skill, hp }, "good"));
}

/** What the hero gets back because an enemy fell (D&D's Dark One's Blessing). Nothing for one who has fallen too. */
const feed = (game: GameData, before: Turn, rng: Rng): Turn =>
  knownEffects(game, before.character, "heal.kill").reduce((turn, { key, effect }) => {
    const c = turn.character;
    const power = effectDice(effect, heroUser(game, c));
    if (c.hp <= 0 || !power) return turn;
    const amount = rollDice(rng, power);
    const source: Source = { ref: "skill", id: key };
    if (effect.temporary) return gainTempHp(turn, source, amount);
    const healed = heal(game, c, amount);
    const character = { ...healed, hp: Math.max(Math.min(healed.hp, healLimit(effect, maxHp(game, c.stats, c.level))), c.hp) };
    const back = character.hp - c.hp;
    return back > 0 ? say({ ...turn, character }, msg("battle.skill.feed", { hero: c.name, skill: source, hp: back }, "good")) : turn;
  }, before);

/** XP, gold, what it drops and, for a boss, the title. Theirs to keep even if the hero then loses or flees. */
function reward(game: GameData, fallen: Turn, enemy: Enemy, rng: Rng): Turn {
  // Nobody gives anything of their own in a sparring fight (the battle's end gives the XP) nor counts as a defeated enemy.
  if (fallen.spar || enemy.hero) return fallen;
  const turn = feed(game, fallen, rng);
  const { xpReward: xp, goldReward: gold } = enemy;
  const before = turn.character;
  const leveled = gainXp(game, before, xp);
  const winner = addDefeated({ ...leveled, gold: leveled.gold + gold }, enemy.id);
  const { character, items } = collectDrops(game, winner, enemy, rng);
  return show(
    { ...turn, character },
    msg("battle.rewards", { xp, gold }, "good"),
    ...levelUpMessages(game, before, winner),
    ...items.map((item) => dropMessage(enemy, item)),
    ...(enemy.final ? [line("boss.title", "good")] : []),
  );
}
