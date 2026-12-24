import type { Foe } from "@/shared/views";

export interface EnemySceneProps {
  /** The whole group, fallen ones included: they fade out and keep their place. */
  foes: readonly Foe[];
}
