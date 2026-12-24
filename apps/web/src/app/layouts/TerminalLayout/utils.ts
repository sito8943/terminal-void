import type { GameState } from "@terminal-void/engine";
import type { ScreenView } from "@/shared/views";

/** Fights are not saved and a half-typed name would be lost: a dialog waits until they are over. */
export const canInterrupt = (game: GameState, view: ScreenView): boolean =>
  game.phase.kind !== "battle" && game.phase.kind !== "encounter" && !view.prompt;
