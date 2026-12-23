import { LONG_LABEL } from "./constants";

/** The parts of a label lined up in columns with spaces: "Axe     Damage 1d10    80 g" → ["Axe", "Damage 1d10", "80 g"]. */
export const labelParts = (label: string): string[] => label.trim().split(/\s{2,}/);

/** Too much to read in half of a narrow phone: a detail under it, or a long label. */
export const isWide = ({ label, detail }: { label: string; detail?: string }): boolean => !!detail || label.length > LONG_LABEL;
