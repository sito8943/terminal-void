import { entryOf, type Enemy } from "@terminal-void/engine";
import type { EnemyPicture } from "@terminal-void/look";
import { LOOK } from "@/shared/lib/game";
import { portraitOf } from "@/shared/views";

/** How tall a sparring opponent's portrait is, next to the tallest enemy (1). */
const HERO_HEIGHT = 0.7;

/**
 * Enemy ids are plain text in the engine: one without a picture is simply not drawn. A sparring opponent has no row of its own:
 * it shows the portrait of its race (and gender) or, in games without those, of its class.
 */
export function imageOf({ id, hero }: Enemy): EnemyPicture | undefined {
  if (!hero) return entryOf<EnemyPicture>(LOOK.pictures.enemies, id);
  const src = portraitOf("races", hero.race, hero.gender) ?? portraitOf("classes", hero.class, hero.gender);
  return src === undefined ? undefined : { src, height: HERO_HEIGHT };
}
