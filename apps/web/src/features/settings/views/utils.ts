import { SCREENS } from "@/shared/lib/screens";
import type { Option } from "@/shared/views/types";

/** An answer to the auto-save question: it is saved, and the title comes next. */
export const autoSaveOption = (label: string, value: boolean): Option => ({
  label,
  effect: { kind: "setting", change: { key: "autoSave", value }, next: SCREENS.title },
});
