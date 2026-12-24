import type { GameState } from "@terminal-void/engine";
import { createGame } from "@/shared/lib/engine";
import { MAX_HEROES } from "./constants";
import type { Hero, Session } from "./types";

type Roster = Pick<Session, "game" | "slot" | "others">;

/** Every hero, the current one included, by slot. */
export const heroesOf = ({ game, slot, others }: Roster): Hero[] =>
  Object.entries({ ...others, [slot]: game })
    .map(([key, kept]) => ({ slot: Number(key), game: kept }))
    .filter((hero) => hero.game.character)
    .toSorted((a, b) => a.slot - b.slot);

/** The first slot without a hero; undefined if there is no room for another. */
export function freeSlot(roster: Roster): number | undefined {
  const taken = new Set(heroesOf(roster).map((hero) => hero.slot));
  return Array.from({ length: MAX_HEROES }, (_, i) => i + 1).find((slot) => !taken.has(slot));
}

/** Makes `game` the current one, in `slot`. The one there was stays with the others. */
export function playAs(session: Session, slot: number, game: GameState): Session {
  const others = heroesOf(session).filter((hero) => hero.slot !== slot);
  return { ...session, slot, game, others: Object.fromEntries(others.map((hero) => [hero.slot, hero.game])) };
}

/** Without that hero. If it was the current one, the next one takes its place, or nobody. */
export function withoutHero(session: Session, slot: number): Session {
  if (slot !== session.slot) {
    const { [slot]: _, ...others } = session.others;
    return { ...session, others };
  }
  const empty: Session = { ...session, game: createGame() };
  const [next] = heroesOf(empty);
  return next ? playAs(empty, next.slot, next.game) : empty;
}
