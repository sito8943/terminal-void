import { expect, it } from "vitest";
import { CURRENT_KEY, SAVE_KEY } from "@/shared/lib/managers/SaveManager/constants";
import { corruptKey, slotKey } from "@/shared/lib/managers/SaveManager/utils";
import { SETTINGS_KEY } from "@/shared/lib/managers/SettingsManager/constants";
import { UPDATED_KEY } from "@/features/update/lib/pwa/constants";
import { STORAGE_PREFIX } from "@/shared/providers/SoundProvider/constants";

it("keeps the names players already have their games under", () => {
  expect([slotKey(SAVE_KEY, 1), slotKey(SAVE_KEY, 2), corruptKey(SAVE_KEY, 1), CURRENT_KEY, SETTINGS_KEY, UPDATED_KEY, STORAGE_PREFIX]).toEqual([
    "terminal-void:save",
    "terminal-void:save:2",
    "terminal-void:save:corrupt",
    "terminal-void:hero",
    "terminal-void:settings",
    "terminal-void:updated",
    "terminal-void",
  ]);
});
