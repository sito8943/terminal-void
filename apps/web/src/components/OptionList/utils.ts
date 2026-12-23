/** The parts of a label lined up in columns with spaces: "Axe     Damage 1d10    80 g" → ["Axe", "Damage 1d10", "80 g"]. */
export const labelParts = (label: string): string[] => label.trim().split(/\s{2,}/);
