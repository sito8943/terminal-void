import type { Option, OptionGroup } from "./types";

/** Between a field and its list. */
const LIST_GAP = 4;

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

/** As written without case or accents, to search in. */
const plain = (text: string): string => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** The options that have what is typed somewhere in their label or their value; a group left with none goes. */
export function filterOptions(options: readonly (Option | OptionGroup)[], typed: string): (Option | OptionGroup)[] {
  const search = plain(typed.trim());
  const fits = ({ value, label }: Option) => plain(label).includes(search) || plain(value).includes(search);
  return options.flatMap<Option | OptionGroup>((option) => {
    if (!("options" in option)) return fits(option) ? [option] : [];
    const inside = option.options.filter(fits);
    return inside.length > 0 ? [{ label: option.label, options: inside }] : [];
  });
}

/** Every option, out of its group. */
export const flatOptions = (options: readonly (Option | OptionGroup)[]): Option[] => options.flatMap((option) => ("options" in option ? [...option.options] : [option]));

/** The next option that can be picked, up or down from one (-1: from outside the list), going round; -1 if none can. */
export function stepOption(options: readonly Option[], from: number, by: 1 | -1): number {
  const start = from < 0 && by < 0 ? options.length : from;
  for (let step = 1; step <= options.length; step++) {
    const index = (((start + by * step) % options.length) + options.length) % options.length;
    if (!options[index]?.disabled) return index;
  }
  return -1;
}

/**
 * Puts the list under its field, or over it when it doesn't fit and there is more room there. It is
 * a popover so that nothing around it, like a dialog, cuts it. Gives back how to stop following the field.
 */
export function placeList(list: HTMLElement | null) {
  const field = list?.parentElement;
  if (!list || !field) return;
  list.showPopover();
  const height = list.offsetHeight;
  const place = () => {
    const { top, bottom, left, width } = field.getBoundingClientRect();
    const isUp = window.innerHeight - bottom < height + LIST_GAP && top > window.innerHeight - bottom;
    Object.assign(list.style, {
      left: `${left}px`,
      width: `${width}px`,
      top: isUp ? "auto" : `${bottom + LIST_GAP}px`,
      bottom: isUp ? `${window.innerHeight - top + LIST_GAP}px` : "auto",
    });
  };
  place();
  window.addEventListener("scroll", place, true);
  window.addEventListener("resize", place);
  return () => {
    window.removeEventListener("scroll", place, true);
    window.removeEventListener("resize", place);
  };
}
