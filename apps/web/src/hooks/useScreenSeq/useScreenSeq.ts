import { useState } from "react";

/** Counter that goes up every time `key` changes (e.g. a new screen). Used to give new lines new ids. */
export function useScreenSeq(key: string): number {
  const [state, setState] = useState({ key, seq: 0 });
  if (state.key !== key) {
    // Adjusting state while rendering is the React-endorsed way to react to a changed prop.
    setState({ key, seq: state.seq + 1 });
    return state.seq + 1;
  }
  return state.seq;
}
