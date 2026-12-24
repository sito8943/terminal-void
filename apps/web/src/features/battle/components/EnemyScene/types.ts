import type { Foe } from "@/shared/views";

export interface EnemySceneProps {
  /** The whole group, fallen ones included: they fade out and keep their place. */
  foes: readonly Foe[];
  /** Damage typed so far this turn, by `enemyTag`: the HP shows it at once, the picture waits for the true `foes`. */
  damage?: ReadonlyMap<string, number>;
}
