import { enemyTag } from "../../lib/effects";
import type { EnemySceneProps } from "./types";
import { imageOf } from "./utils";

/** The enemies in a row, feet on the same line. Decoration only: the panel says who they are and how they are doing. */
export function EnemyScene({ enemies }: EnemySceneProps) {
  return (
    <div aria-hidden="true" className="relative mb-3 flex h-28 shrink-0 items-end justify-center gap-2 border-b border-dim sm:h-40 sm:gap-6">
      {enemies.map((enemy, i) => {
        const image = imageOf(enemy);
        // Fallen enemies stay in the list, so the position tells them apart.
        return image ? (
          <img
            key={i}
            src={image.src}
            alt=""
            data-enemy={enemyTag(enemy)}
            className={`min-w-0 object-contain object-bottom transition-opacity duration-700 motion-safe:animate-fade-in motion-reduce:transition-none ${image.height} ${enemy.hp > 0 ? "" : "opacity-0"}`}
          />
        ) : null;
      })}
    </div>
  );
}
