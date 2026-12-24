import { wantsWide } from "@/shared/lib/icons";
import { LONG_LABEL } from "./constants";
import type { ListedOption } from "./types";

/** The parts of a label lined up in columns with spaces: "Axe     Damage 1d10    80 g" → ["Axe", "Damage 1d10", "80 g"]. */
export const labelParts = (label: string): string[] => label.trim().split(/\s{2,}/);

/** The game wants it so, or it is too much to read in half of a narrow phone: a detail under it, or a long label. */
export const isWide = ({ label, detail, icon }: ListedOption): boolean => !!detail || label.length > LONG_LABEL || (!!icon && wantsWide(icon));

/** Which options take both columns: the wide ones, and the one that would be left alone in its row. */
export function fullRows(options: readonly ListedOption[]): boolean[] {
  const halves = options.flatMap((option, i) => (isWide(option) ? [] : [i]));
  const alone = halves.length % 2 === 1 ? halves.at(-1) : undefined;
  return options.map((option, i) => isWide(option) || i === alone);
}
