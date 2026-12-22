import type { BattleMenu } from "./types";

/** Battle log entries shown on the log screen. */
export const LOG_VISIBLE = 20;

/** Each face of the d20 watch roll is 5%. */
export const WATCH_DIE_PERCENT = 5;

/** Required by the SRD's license (CC-BY-4.0): keep it word for word, in every language. */
export const SRD_ATTRIBUTION =
  "This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.";

export const BATTLE_ROOT: BattleMenu = { kind: "root" };
