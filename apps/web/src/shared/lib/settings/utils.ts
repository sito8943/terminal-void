import { LANGS, type LangCode } from "@/lang";
import { TIP_IDS } from "@/shared/lib/tips/constants";
import { BATTLE_LOGS, DEFAULT_SETTINGS, DICE_CATEGORIES, TEXT_SPEEDS } from "./constants";
import type { DiceVisibility, Settings, TextSpeed } from "./types";

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

const isKeyOf = <K extends string>(table: Record<K, unknown>, value: unknown): value is K =>
  typeof value === "string" && Object.hasOwn(table, value);

/** The tips among the stored values that still exist. */
const knownTips = (value: unknown) => (Array.isArray(value) ? TIP_IDS.filter((id) => value.includes(id)) : DEFAULT_SETTINGS.seenTips);

/**
 * Validates stored settings: unknown or missing values fall back to the defaults. A language the game doesn't offer is
 * dropped, so the browser's (or the game's default) is used.
 */
export function parseSettings(text: string | null | undefined, offered: readonly LangCode[] = LANGS): Settings {
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : null;
  } catch (error) {
    console.warn("The stored settings are not JSON: using the defaults", error);
    data = null;
  }
  const stored = isRecord(data) ? data : {};
  const dice = { ...DEFAULT_SETTINGS.dice };
  if (isRecord(stored.dice)) {
    for (const c of DICE_CATEGORIES) {
      const v = stored.dice[c];
      if (typeof v === "boolean") dice[c] = v;
    }
  }
  return {
    dice,
    lang: offered.find((lang) => lang === stored.lang) ?? DEFAULT_SETTINGS.lang,
    textSpeed: isKeyOf<TextSpeed>(TEXT_SPEEDS, stored.textSpeed) ? stored.textSpeed : DEFAULT_SETTINGS.textSpeed,
    battleLog: BATTLE_LOGS.find((value) => value === stored.battleLog) ?? DEFAULT_SETTINGS.battleLog,
    effects: typeof stored.effects === "boolean" ? stored.effects : DEFAULT_SETTINGS.effects,
    autoSave: typeof stored.autoSave === "boolean" ? stored.autoSave : DEFAULT_SETTINGS.autoSave,
    tips: typeof stored.tips === "boolean" ? stored.tips : DEFAULT_SETTINGS.tips,
    seenTips: knownTips(stored.seenTips),
  };
}

/** The value after this one, and the first again after the last. */
export const nextOf = <T>(values: readonly T[], current: T): T =>
  values[(values.indexOf(current) + 1) % values.length] ?? current;

/** The next volume up, and the lowest again after the highest. */
export const nextVolume = (steps: readonly number[], current: number): number =>
  steps.find((step) => step > current) ?? steps[0] ?? current;

/** Every kind of dice detail shown or hidden at once. */
export const allDice = (visible: boolean): DiceVisibility =>
  Object.fromEntries(DICE_CATEGORIES.map((c) => [c, visible])) as DiceVisibility;
