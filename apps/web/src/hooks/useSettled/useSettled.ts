import { useState } from "react";

/** `value`, but it only changes while `settled`: what is on screen waits for the text that explains it. */
export function useSettled<T>(value: T, settled: boolean): T {
  const [shown, setShown] = useState(() => value);
  if (settled && shown !== value) {
    setShown(value);
    return value;
  }
  return shown;
}
