// The look's shapes with Terminal Void's own ids, so a missing text or a typo doesn't compile.

import type { ContentTexts, FeatureRewardTexts, BaseFeatureTexts, GameTexts, SummonsText } from "@terminal-void/look";
import type { ClassKey, ENEMIES, EnemyKey, FeatureKey, FEATURES, ItemKey, RaceKey, SkillKey, SpellKey, TitleKey, WeaponKey } from "../constants";
import type { AreaKey, RoomKey, ScenarioKey } from "../world";

/** Exactly the words this feature's rewards need. */
export type FeatureTexts<K extends FeatureKey> = BaseFeatureTexts & Pick<FeatureRewardTexts, (typeof FEATURES)[K]["rewards"][number]["do"]>;

/** The enemies that call others: each one needs its line. */
export type SummonerKey = { [K in EnemyKey]: (typeof ENEMIES)[K] extends { summons: unknown } ? K : never }[EnemyKey];

export interface Content extends ContentTexts {
  enemies: Record<EnemyKey, string>;
  weapons: Record<WeaponKey, string>;
  spells: Record<SpellKey, { name: string; description: (dice: string) => string }>;
  skills: Record<SkillKey, { name: string; description: string }>;
  items: Record<ItemKey, { name: string; description: string }>;
  classes: Record<ClassKey, string>;
  races: Record<RaceKey, string>;
  titles: Record<TitleKey, string>;
  areas: Record<AreaKey, string>;
  scenarios: Record<ScenarioKey, string>;
  rooms: Record<RoomKey, { name: string; description: string }>;
  features: { [K in FeatureKey]: FeatureTexts<K> };
  summons: Record<SummonerKey, SummonsText>;
}

export interface Texts extends GameTexts {
  content: Content;
}
