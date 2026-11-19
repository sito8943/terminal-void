import { t } from "../lang";
import { SCREENS } from "../lib/screens";
import type { Option } from "./types";

export const BACK_OPTION: Option = { label: t.options.back, effect: { kind: "go", screen: SCREENS.menu } };

/** Battle log entries shown on the log screen. */
export const LOG_VISIBLE = 20;
