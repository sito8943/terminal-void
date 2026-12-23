import { expect, it } from "vitest";
import { SAVE_KEY, CORRUPT_SAVE_KEY } from "../managers/SaveManager/constants";
import { SETTINGS_KEY } from "../managers/SettingsManager/constants";
import { UPDATED_KEY } from "../pwa/constants";
import { STORAGE_PREFIX } from "../../providers/SoundProvider/constants";

it("keeps the names players already have their games under", () => {
  expect([SAVE_KEY, CORRUPT_SAVE_KEY, SETTINGS_KEY, UPDATED_KEY, STORAGE_PREFIX]).toEqual([
    "terminal-void:save",
    "terminal-void:save:corrupt",
    "terminal-void:settings",
    "terminal-void:updated",
    "terminal-void",
  ]);
});
