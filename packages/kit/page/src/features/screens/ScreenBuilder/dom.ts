const scrolling = (): ScrollBehavior => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");

/** The field of a text, once the page shows it in its language. False: not there yet. */
export function focusText(key: string): boolean {
  const field = document.querySelector(`[data-key="${CSS.escape(key)}"]`);
  const input = field?.matches("textarea, input") ? field : field?.querySelector("textarea, input");
  if (!(input instanceof HTMLElement)) return false;
  input.scrollIntoView({ block: "center", behavior: scrolling() });
  input.focus({ preventScroll: true });
  return true;
}

/** Scrolls to a part of the panel and gives it the focus. False: not there yet. */
function focusPart(selector: string): boolean {
  const part = document.querySelector<HTMLElement>(selector);
  if (!part) return false;
  part.scrollIntoView({ block: "nearest", behavior: scrolling() });
  part.focus({ preventScroll: true });
  return true;
}

/** The card of an option. */
export const focusCard = (id: string): boolean => focusPart(`[data-card="${CSS.escape(id)}"]`);

/** The fields of the corner box or of its buttons. */
export const focusBox = (part: string): boolean => focusPart(`[data-box="${CSS.escape(part)}"]`);
