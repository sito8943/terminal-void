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
