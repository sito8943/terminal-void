import type { GameState } from "@terminal-void/engine";
import type { ScreenView } from "../../views";

/** True on devices with a mouse/trackpad (not touch-only). */
export const hasFinePointer = (): boolean => window.matchMedia?.("(pointer: fine)").matches === true;

/** Fights are not saved and a half-typed name would be lost: a dialog waits until they are over. */
export const canInterrupt = (game: GameState, view: ScreenView): boolean =>
  game.phase.kind !== "battle" && game.phase.kind !== "encounter" && !view.prompt;
