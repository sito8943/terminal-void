import { STICK_THRESHOLD_PX } from "./constants";

export interface ScrollBox {
  scrollTop: number;
  clientHeight: number;
  scrollHeight: number;
}

/** True when the box is scrolled to (or near) its end. */
export function isNearBottom(box: ScrollBox): boolean {
  return box.scrollTop + box.clientHeight >= box.scrollHeight - STICK_THRESHOLD_PX;
}

/**
 * Whether to keep following after a scroll event. Only the reader scrolling up lets go; the box itself
 * shrinking (e.g. the panel appearing below it) leaves scrollTop as it was and must not.
 */
export function nextStick(stick: boolean, box: ScrollBox, lastTop: number): boolean {
  if (isNearBottom(box)) return true;
  return box.scrollTop < lastTop ? false : stick;
}
