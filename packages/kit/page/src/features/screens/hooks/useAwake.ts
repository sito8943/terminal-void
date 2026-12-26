import { useCallback, useEffect, useRef, useState } from "react";

/** True until `ms` pass with no `wake`; each `wake` starts the count again. */
export function useAwake(ms: number): [boolean, () => void] {
  const [isAwake, setAwake] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const wake = useCallback(() => {
    setAwake(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAwake(false), ms);
  }, [ms]);
  useEffect(() => {
    wake();
    return () => clearTimeout(timer.current);
  }, [wake]);
  return [isAwake, wake];
}
