// When an effect happens and who it is for: what it says, or what is usual for its kind.

import type { Condition } from "../battle/types";
import { EFFECTS } from "./constants";
import type { Effect, EffectKind, EffectMoment, EffectRule, EffectTarget, Inflict, PassiveEffects } from "./types";

/** The moments a kind of effect can happen at; the first one is the usual. */
export const momentsOf = (kind: EffectKind): readonly EffectMoment[] => Object.keys(EFFECTS[kind]) as EffectMoment[];

/** The moment this effect happens. */
export const momentOf = (effect: Effect): EffectMoment => ("when" in effect ? effect.when : undefined) ?? momentsOf(effect.do)[0] ?? "use";

/** What is always true of this effect, where and when it happens. */
export const ruleOf = (effect: Effect): EffectRule | undefined => EFFECTS[effect.do][momentOf(effect)];

/** Who this effect is for. */
export const toOf = (effect: Effect): EffectTarget => ("to" in effect ? effect.to : undefined) ?? ruleOf(effect)?.to[0] ?? "self";

export const isUsed = (effect: Effect): boolean => momentOf(effect) === "use";

/** Whether this is an effect that works by itself, of this kind at this moment. */
export const isPassive = <K extends keyof PassiveEffects>(effect: Effect, kind: K): effect is PassiveEffects[K] => `${effect.do}.${momentOf(effect)}` === kind;

/** The conditions an effect can leave: its own, and the one it becomes. */
export const conditionsLeft = ({ condition, becomes }: Inflict): readonly Condition[] => (becomes === undefined ? [condition] : [condition, becomes]);
