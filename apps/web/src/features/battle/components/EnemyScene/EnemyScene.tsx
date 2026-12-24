import { enemyTag } from "@/shared/lib/effects";
import { useLocale } from "@/shared/providers";
import type { EnemySceneProps } from "./types";
import { imageOf } from "./utils";

/** The enemies in a row, feet on the same line, and how each one is doing underneath. Small screens leave out the AC to keep room for the story. */
export function EnemyScene({ foes, damage }: EnemySceneProps) {
  const { t } = useLocale();
  return (
    <ul className="mb-2 flex shrink-0 list-none justify-center p-0">
      {foes.map(({ enemy, name, hp, ac, notes }, i) => {
        const image = imageOf(enemy);
        // Only the true HP hides it: an enemy killed by a line still typing breaks apart with its own line ("fall").
        const fallen = enemy.hp <= 0;
        const shownHp = Math.max(0, enemy.hp - (damage?.get(enemyTag(enemy)) ?? 0));
        const fade = `transition-opacity duration-700 motion-safe:animate-fade-in motion-reduce:transition-none ${fallen ? "opacity-0" : ""}`;
        // Fallen enemies stay in the list, so the position tells them apart.
        return (
          <li key={i} aria-hidden={fallen || undefined} className="flex min-w-0 max-w-44 flex-1 flex-col">
            <div className="relative flex h-[min(7rem,13dvh)] items-end justify-center border-b border-dim px-1 sm:h-[min(10rem,20dvh)]">
              {image && (
                <img src={image.src} alt="" data-enemy={enemyTag(enemy)} className={`min-w-0 object-contain object-bottom ${fade}`} style={{ height: `${image.height * 100}%` }} />
              )}
            </div>
            <div className={`pt-1 text-center text-xs leading-4 max-[380px]:text-[10px] max-[380px]:leading-3.5 ${fade}`}>
              <p className="break-words">{name}</p>
              <div aria-hidden="true" className="mx-auto my-0.5 h-1 max-w-24 bg-dim/30">
                <div className="h-full bg-bad transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${(100 * shownHp) / enemy.maxHp}%` }} />
              </div>
              <p className="flex flex-wrap justify-center gap-x-2">
                <span>{shownHp === enemy.hp ? hp : t.ui.sheet.foeHp(shownHp, enemy.maxHp)}</span>
                <span className="text-dim short:hidden">{ac}</span>
              </p>
              {notes.length > 0 && <p className="break-words text-warn">{notes.join(", ")}</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
