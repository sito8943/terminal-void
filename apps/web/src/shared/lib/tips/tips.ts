import type { Message, MessageKey } from "@terminal-void/engine";
import { hasCheck } from "@/shared/lib/engine";
import { SCREENS } from "@/shared/lib/screens";
import type { Session, Turn } from "@/shared/lib/session";
import { BASIC_TIPS, TIP_IDS } from "./constants";
import type { TipId } from "./types";

const ATTACKS: ReadonlySet<MessageKey> = new Set<MessageKey>(["battle.hit", "battle.crit", "battle.miss", "battle.spell.strike", "battle.spell.miss"]);
const SPELLS_CAST: ReadonlySet<MessageKey> = new Set<MessageKey>(["battle.spell.cast", "battle.spell.hit", "battle.spell.strike", "battle.spell.miss"]);

/** Whether this turn is a moment the tip is about. */
function applies(tip: TipId, before: Session, after: Session, messages: readonly Message[]): boolean {
  const said = (...keys: MessageKey[]) => messages.some((m) => keys.includes(m.key));
  switch (tip) {
    case "level":
      return said("battle.levelUp");
    case "turn":
      return said("battle.turn");
    case "encounter":
      // It tells about sneaking past: a game without that check has nothing to say here.
      return after.game.phase.kind === "encounter" && hasCheck("sneak");
    case "armor":
      return said(...ATTACKS);
    case "magic":
      return after.battleMenu.kind === "spells" || (after.screen === SCREENS.spells && before.screen !== SCREENS.spells) || said(...SPELLS_CAST);
    case "camp":
      return said("camp.made");
  }
}

/** The tip to show after a turn of the session, if any: at most one, and never one already seen. */
export function tipFor(before: Session, { session, entries }: Pick<Turn, "session" | "entries">, seen: readonly TipId[]): TipId | null {
  const messages = entries.flatMap((e) => (e.type === "engine" ? [e.message] : []));
  const veteran = (before.game.character?.level ?? 1) > 1;
  return TIP_IDS.find((tip) => !seen.includes(tip) && !(veteran && BASIC_TIPS.has(tip)) && applies(tip, before, session, messages)) ?? null;
}
