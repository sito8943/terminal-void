import { STICK_THRESHOLD_PX } from "./constants";

export function isNearBottom(): boolean {
  const doc = document.documentElement;
  return window.innerHeight + window.scrollY >= doc.scrollHeight - STICK_THRESHOLD_PX;
}
