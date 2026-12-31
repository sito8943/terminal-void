import { useEffect, useRef, useState } from "react";

/**
 * For inputs that say "input" all the way while they are dragged (color, range): what is picked shows at once, and is stored when the
 * browser says "change", once the maker lets go.
 */
export function useNativeChange(value: string, onCommit: (value: string) => void) {
  const ref = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<string>();
  const commit = useRef(onCommit);
  useEffect(() => {
    commit.current = onCommit;
  });
  // What is stored changed: it wins over what was picked.
  useEffect(() => setDraft(undefined), [value]);
  useEffect(() => {
    const input = ref.current;
    const changed = () => input && commit.current(input.value);
    input?.addEventListener("change", changed);
    return () => input?.removeEventListener("change", changed);
  }, []);
  return { ref, value: draft ?? value, onChange: (event: { target: { value: string } }) => setDraft(event.target.value) };
}
