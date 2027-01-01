import type { AttackTexts } from "@terminal-void/look";
import { entryOf, type Defense, type Message, type Name, type Names, type QuestObjective } from "@terminal-void/engine";
import { npcName, questGiver } from "@/shared/lib/engine";
import { GAME } from "@/shared/lib/game";
import type { DiceVisibility } from "@/shared/lib/settings";
import { DEFAULT_LANG, LANGS } from "./constants";
import { featureTexts } from "./features";
import type { AnyFeatureTexts, LangCode, Locale, MessageExtra } from "./types";

const lookup = (table: Record<string, string>, id: string): string => table[id] ?? id;

/** The name in a text that is a name alone or `{ name, … }`. */
export const nameOfText = (text: unknown): string | undefined =>
  typeof text === "string" ? text : typeof text === "object" && text !== null && "name" in text && typeof text.name === "string" ? text.name : undefined;

/** An enemy's texts: its name alone, or with what players read about it. */
const enemyTexts = (t: Locale, id: string): { name?: string; description?: string } => {
  const texts: unknown = entryOf(t.content.enemies, id);
  return typeof texts === "string" ? { name: texts } : typeof texts === "object" && texts !== null ? (texts as { name?: string; description?: string }) : {};
};

/** An attack's texts: its name alone, or with the line its hits say. */
const attackTexts = (t: Locale, id: string): Partial<AttackTexts> => {
  const texts = entryOf(t.content.attacks ?? {}, id);
  return typeof texts === "string" ? { name: texts } : (texts ?? {});
};

/** What players read about an enemy in battle, if its game says it. */
export const enemyDescription = (t: Locale, id: string): string | undefined => enemyTexts(t, id).description || undefined;

/** For a class, race or title: the hero's gender may change its name. */
const nameFor = (t: Locale, table: "classes" | "races" | "titles", id: string, gender = ""): string =>
  entryOf(entryOf(t.content.byGender ?? {}, gender)?.[table] ?? {}, id) ?? lookup(t.content[table] ?? {}, id);

export const titleName = (t: Locale, id: string, gender?: string): string => nameFor(t, "titles", id, gender);

/** Translated name of a content ref; plain strings (the hero's name) pass through. Unknown ids show as-is. */
export function resolveName(t: Locale, name: Name): string {
  if (typeof name === "string") return name;
  switch (name.ref) {
    case "enemy":
      return name.number === undefined ? (enemyTexts(t, name.id).name ?? name.id) : `${enemyTexts(t, name.id).name ?? name.id} ${name.number}`;
    case "skill":
      return t.content.skills[name.id]?.name ?? name.id;
    case "spell":
      return t.content.spells[name.id]?.name ?? name.id;
    case "class":
      return nameFor(t, "classes", name.id, name.gender);
    case "race":
      return nameFor(t, "races", name.id, name.gender);
    case "gender":
      return lookup(t.content.genders ?? {}, name.id);
    case "item":
      return t.content.items[name.id]?.name ?? name.id;
    case "room":
      return t.content.rooms[name.id]?.name ?? name.id;
    case "area":
      return lookup(t.content.areas, name.id);
    case "scenario":
      return lookup(t.content.scenarios, name.id);
    case "npc":
      return npcLabel(t, name.id);
    case "quest":
      return entryOf(t.content.quests ?? {}, name.id)?.name ?? name.id;
    case "fighter":
      return [name.race && resolveName(t, { ref: "race", id: name.race, gender: name.gender }), resolveName(t, { ref: "class", id: name.id, gender: name.gender })].filter(Boolean).join(" ");
    case "feature":
      return featureTexts(t.content.features, name)?.name ?? name.id;
    case "damageType":
      return nameOfText(entryOf(t.content.damageTypes ?? {}, name.id)) ?? name.id;
    case "enemyType":
      return nameOfText(entryOf(t.content.enemyTypes ?? {}, name.id)) ?? name.id;
    case "attack":
      return attackTexts(t, name.id).name ?? name.id;
  }
}

/** An NPC's words in a language: its name, description and lines. */
export const npcTexts = (t: Locale, id: string): { name?: string; description?: string; lines?: string[]; after?: string[] } => entryOf(t.content.npcs ?? {}, id) ?? {};

/** What an NPC is called: its name in the texts, else the one the dictionary gave it, else what it is ("Elf Wizard"), else its id. */
function npcLabel(t: Locale, id: string): string {
  const { race, class: job } = entryOf(GAME.npcs ?? {}, id) ?? {};
  const kind = [race && resolveName(t, { ref: "race", id: race }), job && resolveName(t, { ref: "class", id: job })].filter(Boolean).join(" ");
  return npcTexts(t, id).name || npcName(id) || kind || id;
}

/** One name, or a group of them joined ("Goblin 1 and Wolf"). */
export const resolveNames = (t: Locale, names: Names): string =>
  Array.isArray(names) ? t.ui.lines.list(names.map((n) => resolveName(t, n))) : resolveName(t, names);

/** A condition's name: the game's, else the app's for the built-in ones, else its id. */
export const conditionName = (t: Locale, id: string): string => t.content.conditions?.[id]?.name ?? t.ui.sheet.conditions[id] ?? id;

/** What a quest objective asks for: the game's own label, else one made from the objective. */
export function objectiveLabel(t: Locale, objective: QuestObjective, written?: string): string {
  if (written) return written;
  const { objective: label } = t.ui.lines;
  if ("go" in objective) return label.go(resolveName(t, { ref: "room", id: objective.go }));
  if ("talk" in objective) return label.talk(resolveName(t, { ref: "npc", id: objective.talk }));
  return label.defeat(resolveName(t, { ref: "enemy", id: objective.defeat }), objective.count ?? 1);
}

/** A quest's words in a language: `talk` is the line of the message's NPC, `objective` the label of the one at `index`. */
function questTexts(t: Locale, id: string, npc: Name | undefined, index: number | undefined, indexes: readonly number[] = []): MessageExtra["quest"] {
  const words = entryOf(t.content.quests ?? {}, id);
  const labelAt = (at: number): string | undefined => {
    const objective = GAME.quests?.[id]?.objectives[at];
    return objective && objectiveLabel(t, objective, words?.objectives?.[at]);
  };
  const giver = GAME.quests?.[id]?.deliver ? questGiver(id) : undefined;
  return {
    offer: words?.offer,
    reminder: words?.reminder,
    talk: typeof npc === "object" ? words?.talk?.[npc.id] : undefined,
    objective: index === undefined ? undefined : labelAt(index),
    next: indexes.flatMap((at) => labelAt(at) ?? []),
    done: words?.done,
    giver: giver === undefined ? undefined : npcLabel(t, giver),
  };
}

/** What an NPC says when it gives something, in the app's own words: it has no feature texts. */
const npcRewardTexts = (t: Locale, npc: string): AnyFeatureTexts => {
  const { npcGives } = t.ui.lines;
  return {
    name: npc, here: "", option: "", detail: () => "", success: "", fail: () => "",
    loot: { gold: (gold, total) => npcGives.gold(npc, gold, total), item: (item) => npcGives.item(npc, item) },
    mana: { gained: (mp) => npcGives.mana(npc, mp), full: "" },
    xp: { gained: (xp) => npcGives.xp(npc, xp) },
  };
};

const extraOf = (t: Locale, params: object): MessageExtra => {
  const { feature, skill, condition, weapon, npc, quest, index, indexes } = params as { feature?: Name; skill?: Name; condition?: unknown; weapon?: Name; npc?: Name; quest?: Name; index?: number; indexes?: readonly number[] };
  return {
    attack: typeof weapon === "object" && weapon.ref === "attack" ? attackTexts(t, weapon.id) : undefined,
    condition: typeof condition === "string" ? { ...t.content.conditions?.[condition], name: conditionName(t, condition) } : undefined,
    feature: feature === undefined ? undefined : typeof feature === "object" && feature.ref === "npc" ? npcRewardTexts(t, npcLabel(t, feature.id)) : featureTexts(t.content.features, feature),
    npc: typeof npc === "object" && npc.ref === "npc" ? { lines: npcTexts(t, npc.id).lines, after: npcTexts(t, npc.id).after } : undefined,
    quest: typeof quest === "object" ? questTexts(t, quest.id, npc, index, indexes) : undefined,
    skill: typeof skill !== "object" ? undefined : skill.ref === "spell" ? t.content.spells[skill.id] : skill.ref === "skill" ? (t.content.skills[skill.id] ?? t.content.spells[skill.id]) : undefined,
  };
};

/** How the target's defenses changed a hit, in brackets before the line's last mark: " (resists dark)"; "" for a plain hit. */
function defenseNote(t: Locale, params: object): string {
  const { defense, damageType, healed } = params as Defense;
  if (defense === undefined || damageType === undefined) return "";
  const what = t.ui.sheet.raceDefense[defense](resolveName(t, damageType).toLowerCase());
  return ` (${healed ? `${what} ${t.ui.sheet.hitHealed(healed)}` : what})`;
}

/** Engine message → text in the given locale, with the dice details `show` allows ("" if nothing to show). */
export function formatMessage(t: Locale, message: Message, show: DiceVisibility): string {
  const params = Object.fromEntries(
    // Objectives' places in their quest are numbers, not names.
    Object.entries(message.params).map(([k, v]) => [k, typeof v === "number" || k === "indexes" ? v : resolveNames(t, v as Names)]),
  );
  const render = t.messages[message.key] as (p: typeof params, s: DiceVisibility, extra: MessageExtra) => string;
  const text = render(params, show, extraOf(t, message.params));
  const note = defenseNote(t, message.params);
  return note ? text.replace(/([.!]?)$/, `${note}$1`) : text;
}

/** First offered language in the browser's preferences, else the default. */
export function detectLang(
  languages: readonly string[],
  offered: readonly LangCode[] = LANGS,
  fallback: LangCode = DEFAULT_LANG,
): LangCode {
  for (const tag of languages) {
    const code = tag.slice(0, 2).toLowerCase();
    const found = offered.find((lang) => lang === code);
    if (found) return found;
  }
  return fallback;
}
