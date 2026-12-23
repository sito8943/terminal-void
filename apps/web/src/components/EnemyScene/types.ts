import type { Foe } from "../../views";

export interface EnemySceneProps {
  /** The whole group, fallen ones included: they fade out and keep their place. */
  foes: readonly Foe[];
}

export interface EnemyImage {
  src: string;
  /** Tailwind class: height next to the tallest monsters, so a kobold looks small beside an ogre. */
  height: string;
}
