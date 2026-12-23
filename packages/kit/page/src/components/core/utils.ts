interface NumberRules {
  min?: number;
  max?: number;
  /** With decimals too, not only whole numbers. */
  isDecimal?: boolean;
  isRequired?: boolean;
}

/** The number in a text. Null: nothing is written, and it may be so. Undefined: it isn't one that fits. */
export function readNumber(text: string, { min = -Infinity, max = Infinity, isDecimal = false, isRequired = false }: NumberRules): number | null | undefined {
  const written = text.trim().replace(",", ".");
  if (written === "") return isRequired ? undefined : null;
  // Number() also reads "0x10" and "1e3".
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(written)) return undefined;
  const value = Number(written);
  return value >= min && value <= max && (isDecimal || Number.isInteger(value)) ? value : undefined;
}
