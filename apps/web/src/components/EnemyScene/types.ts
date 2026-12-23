import type { Enemy } from "@terminal-void/engine";

export interface EnemySceneProps {
  /** The whole group, fallen ones included: they fade out and keep their place. */
  enemies: readonly Enemy[];
}

export interface EnemyImage {
  src: string;
  /** Tailwind class: height next to the tallest monsters, so a kobold looks small beside an ogre. */
  height: string;
}
