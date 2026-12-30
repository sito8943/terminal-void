// The engine's shared types in one place; each one lives in its domain's types.ts.
// Everything is plain data (JSON-serializable) and treated as immutable.
// The engine holds no user-facing text: content has ids, messages have keys (see messages/types.ts).

export type { BattleEffects, BattleSpar, BattleState, Combatant, Condition, ConditionEnd, ConditionHit, ConditionStats, Edge, TurnBudget, UnarmedStrikes } from "./battle/types";
export type { Character, ClassStats, GenderData, RaceStats, StartingItems } from "./character/types";
export type { AttackSource, DamagePart, DamageSource, DamageTypeData, DefenseAmounts, Defenses } from "./damage/types";
export type { Dice } from "./dice/types";
export type { DamageCondition, DiceByLevel, Effect } from "./effects/types";
export type { Drop, Enemy, EnemyAttack, EnemyAttackOption, EnemyStats, EnemyType, Mechanic, MechanicCondition, SparHero } from "./enemies/types";
export type { BattlePhase, GameState, Phase } from "./game/types";
export type { BagItem, Item, Potion, Throwable, Weapon } from "./inventory/types";
export type { Defense, Message, MessageKey, MessageParams, Name, Names, Ref, RefKind, Tone } from "./messages/types";
export type { Learnable, Skill, Uses } from "./skills/types";
export type { Spell } from "./spells/types";
export type { SaveKey, Scores, StatData } from "./stats/types";
