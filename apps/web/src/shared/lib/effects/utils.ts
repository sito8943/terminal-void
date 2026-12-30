import { entryOf, harmOf, type Effect, type Message, type Name, type Ref } from "@terminal-void/engine";
import type { HistoryEntry } from "@/shared/lib/session";
import { GAME, LOOK } from "@/shared/lib/game";
import { ARRIVAL_KEYS, MAX_SOUNDS, MINOR_SOUNDS } from "./constants";
import type { Element, GameEffect, SoundKey } from "./types";

const isEnemy = (name: Name): name is Ref => typeof name !== "string" && name.ref === "enemy";

/** The element the look gives a damage type, if any. */
const typeElement = (type?: string): Element | undefined => (type === undefined ? undefined : entryOf<Element>(LOOK.damageElements, type));

/** The element of a spell (or of a skill that hits like one) comes from its damage type; with none, or none in the look, there is none (the caller falls back to "force"). */
function elementOf(source: Name): Element | undefined {
  if (typeof source === "string") return undefined;
  const row = entryOf<{ effects: readonly Effect[] }>(source.ref === "skill" ? GAME.skills : GAME.spells, source.id);
  return typeElement(row && harmOf(row.effects)?.damageType);
}

/** An attack that lands: on an enemy it flashes, on the hero the screen shakes. */
const strike = (target: Name, damage: number, sound: SoundKey, critical = false, element?: Element): GameEffect =>
  isEnemy(target) ? { sound, scene: { kind: "strike", target, critical, element } } : { sound: "hurt", scene: { kind: "hurt", damage } };

const dodge = (target: Name): GameEffect => ({ sound: "miss", scene: isEnemy(target) ? { kind: "dodge", target } : undefined });

const glow = (sound: SoundKey, color: "good" | "warn" | "story"): GameEffect => ({ sound, scene: { kind: "glow", color } });

/** What a message sounds and looks like, or null. `cast`: element of the last spell, for the messages that don't repeat it. */
export function effectOf(message: Message, cast: Element = "force"): GameEffect | null {
  switch (message.key) {
    case "battle.hit":
    case "battle.throw":
      return strike(message.params.target, message.params.damage, "hit");
    case "battle.crit":
      return strike(message.params.target, message.params.damage, "crit", true);
    case "battle.miss":
    case "battle.spell.miss":
    case "battle.spell.stopped":
    case "battle.spell.saved":
      return dodge(message.params.target);
    case "battle.spell.hit":
    case "battle.spell.strike": {
      const element = elementOf(message.params.spell) ?? cast;
      return strike(message.params.target, message.params.damage, element, false, element);
    }
    case "battle.spell.burst":
    case "battle.spell.half":
      return strike(message.params.target, message.params.damage, cast, false, cast);
    case "battle.skill.extra":
    case "battle.skill.graze":
      return strike(message.params.target, message.params.damage, "hit");
    case "battle.extra": {
      const { damageType } = message.params;
      const element = typeof damageType === "string" ? undefined : typeElement(damageType.id);
      return strike(message.params.target, message.params.damage, element ?? "hit", false, element);
    }
    case "battle.spell.condition":
      return strike(message.params.target, 0, "force", false, "force");
    case "battle.spell.mark":
      return strike(message.params.target, 0, "force", false, elementOf(message.params.spell) ?? "force");
    case "battle.spell.shield":
    case "battle.skill.shape":
    case "battle.skill.tempHp":
      return glow("shield", "story");
    case "battle.potion.mp":
    case "inventory.used.mp":
    case "rest.mana":
    case "rest.manaFull":
    case "feature.mana":
      return glow("mana", "story");
    case "battle.potion":
    case "battle.potion.both":
    case "battle.skill.heal":
    case "battle.spell.heal":
    case "battle.spell.drain":
    case "battle.skill.feed":
    case "inventory.used":
    case "inventory.used.both":
    case "rest.heal":
    case "rest.perfect":
      return glow("heal", "good");
    case "battle.victory":
      return { sound: "fall", scene: isEnemy(message.params.enemy) ? { kind: "fall", target: message.params.enemy } : undefined };
    case "battle.levelUp":
      return glow("levelUp", "warn");
    case "explore.treasure.found":
    case "feature.gold":
    case "feature.item":
    case "battle.drop":
    case "boss.loot":
      return glow("treasure", "warn");
    case "feature.hurt":
      return { sound: "hurt", scene: { kind: "hurt", damage: message.params.damage } };
    case "boss.appears":
      return { sound: "boss", scene: { kind: "blackout" } };
    case "boss.raises":
      return { sound: "boss" };
    case "battle.defeat.1":
    case "battle.defeat.group":
      return { sound: "defeat", scene: { kind: "powerOff" } };
    case "explore.roll":
    case "move.room":
      return { sound: "step" };
    case "explore.battle.appears":
    case "explore.battle.group":
    case "explore.surprise.appears":
    case "explore.surprise.group":
    case "rest.ambush.appears":
    case "rest.ambush.group":
      return { sound: "alert" };
    case "battle.order":
      return { sound: "fight" };
    case "battle.turn":
      return { sound: "turn" };
    case "battle.flee.1":
      return { sound: "flee" };
    case "battle.fleeFailed":
      return { sound: "fleeFailed" };
    case "shop.bought":
    case "shop.sold":
      return { sound: "coins" };
    case "inventory.equipped":
      return { sound: "equip" };
    default:
      return null;
  }
}

/** Effects of some history lines, and the element of the last spell for the lines still to come. */
export function readEffects(entries: readonly HistoryEntry[], cast?: Element): { effects: GameEffect[]; cast?: Element } {
  const effects: GameEffect[] = [];
  for (const entry of entries) {
    if (entry.type === "feedback" && entry.key === "saved") effects.push({ sound: "save" });
    if (entry.type !== "engine") continue;
    if (entry.message.key === "battle.spell.cast" || entry.message.key === "battle.spell.answer") cast = elementOf(entry.message.params.spell) ?? cast;
    const effect = effectOf(entry.message, cast);
    if (effect) effects.push(effect);
  }
  return { effects, cast };
}

/** The enemy a message hurts, and by how much; null when it hurts none. */
export function damageOf(message: Message): { target: Ref; damage: number } | null {
  switch (message.key) {
    case "battle.hit":
    case "battle.throw":
    case "battle.crit":
    case "battle.spell.hit":
    case "battle.spell.strike":
    case "battle.spell.burst":
    case "battle.spell.half":
    case "battle.skill.extra":
    case "battle.skill.graze":
    case "battle.extra":
      return isEnemy(message.params.target) ? { target: message.params.target, damage: message.params.damage } : null;
    default:
      return null;
  }
}

/**
 * What a hit really took after the enemy's defenses: the engine says them on the line right after it ("resists: only 3"), and that
 * line counts even before it is typed, so the HP never drops further than it will stay. Absorbing heals, which waits like any healing.
 */
function defendedDamage(next: HistoryEntry | undefined, target: Ref, rolled: number): number {
  if (next?.type !== "engine") return rolled;
  const { message } = next;
  switch (message.key) {
    case "battle.weak":
    case "battle.resists":
    case "battle.immune":
      return isEnemy(message.params.enemy) && enemyTag(message.params.enemy) === enemyTag(target) ? message.params.damage : rolled;
    case "battle.absorbs":
      return isEnemy(message.params.enemy) && enemyTag(message.params.enemy) === enemyTag(target) ? 0 : rolled;
    default:
      return rolled;
  }
}

/** Damage each enemy (by `enemyTag`) takes in the history lines after `afterId` up to `typedId`, after its defenses. */
export function damageTyped(history: readonly (HistoryEntry & { id: number })[], afterId: number, typedId: number): Map<string, number> {
  const taken = new Map<string, number>();
  history.forEach((line, i) => {
    if (line.type !== "engine" || line.id <= afterId || line.id > typedId) return;
    const hurt = damageOf(line.message);
    if (!hurt) return;
    const tag = enemyTag(hurt.target);
    taken.set(tag, (taken.get(tag) ?? 0) + defendedDamage(history[i + 1], hurt.target, hurt.damage));
  });
  return taken;
}

/** Whether the line that brings in the latest enemies is typed already (`typedId`: the last line that is). */
export function haveArrived(history: readonly (HistoryEntry & { id: number })[], typedId: number): boolean {
  const arrival = history.filter((l) => l.type === "engine" && ARRIVAL_KEYS.has(l.message.key)).at(-1);
  return arrival !== undefined && arrival.id <= typedId;
}

/** The last different sounds, in order. If they don't all fit, the minor ones go first. */
export function soundsToPlay(effects: readonly GameEffect[]): SoundKey[] {
  const latest = [...new Set(effects.map((e) => e.sound).toReversed())];
  const major = latest.filter((s) => !MINOR_SOUNDS.has(s)).slice(0, MAX_SOUNDS);
  const minor = latest.filter((s) => MINOR_SOUNDS.has(s)).slice(0, MAX_SOUNDS - major.length);
  return latest.filter((s) => major.includes(s) || minor.includes(s)).toReversed();
}

/** Finds an enemy's picture on the page: "goblin-2", or "orc-0" when there is only one. */
export const enemyTag = ({ id, number = 0 }: { id: string; number?: number }): string => `${id}-${number}`;
