import { useState } from "react";

/**
 * `value`, but it only changes while `settled`: what is on screen waits for the text that explains it.
 * `settled` can depend on what is shown now.
 */
export function useSettled<T>(value: T, settled: boolean | ((shown: T) => boolean)): T {
  const [shown, setShown] = useState(() => value);
  const canChange = typeof settled === "function" ? settled(shown) : settled;
  if (canChange && shown !== value) {
    setShown(value);
    return value;
  }
  return shown;
}
