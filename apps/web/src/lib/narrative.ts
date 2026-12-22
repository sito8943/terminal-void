import type { MessageKey } from "@terminal-void/engine";

/**
 * Story lines (scene, atmosphere) are shown in italics; mechanics (hits, rewards, errors) stay
 * upright and dice details get their own color.
 */
export const NARRATIVE_KEYS: ReadonlySet<MessageKey> = new Set<MessageKey>([
  "game.welcome",
  "game.waiting",
  "game.carry",
  "game.begins",
  "move.room",
  "explore.surprise.1",
  "explore.surprise.appears",
  "explore.surprise.group",
  "explore.battle.1",
  "explore.battle.2",
  "explore.battle.appears",
  "explore.battle.group",
  "explore.treasure.1",
  "explore.treasure.2",
  "explore.nothing.1",
  "explore.nothing.2",
  "explore.nothing.3",
  "check.sneak.success",
  "check.sneak.fail",
  "check.spot.success",
  "check.spot.fail",
  "chest.opened",
  "inscription.read",
  "inscription.fail",
  "battle.flee.1",
  "battle.flee.2",
  "battle.defeat.1",
  "battle.defeat.group",
  "battle.defeat.2",
  "camp.made",
  "camp.broken",
  "rest.start",
  "rest.ambush.1",
  "rest.ambush.appears",
  "rest.ambush.group",
  "rest.perfect",
]);
