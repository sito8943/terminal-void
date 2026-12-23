import type { UiTexts } from "../../lang";

export interface UpdateDialogProps {
  texts: UiTexts["update"];
  /** Hero whose game is saved before updating, or null if there is none. */
  hero: string | null;
  /** Saves the game. False: it could not, so nothing is updated. */
  onSave: () => boolean;
  /** The reboot sequence ended: time to load the new version. */
  onInstall: () => void;
  onLater: () => void;
}

export type UpdateStage = "ask" | "rebooting" | "failed";
