import { useToast } from "@sito/ui";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { WORDS } from "@/lang";
import { useStudio } from "@/shared/hooks";
import { guardLeaving, withEdit, type Change, type Edit, type Project, type Result } from "@/shared/lib";
import type { Studio } from "@/shared/providers/StudioContext";

/**
 * Changes kept on the page until `save`: the forms under `studio` show them at once and write nothing.
 * `save` writes them all as one change, in the order they were made, so undo takes them back together.
 * While some wait, leaving asks first, and Ctrl+S or ⌘S saves. `name`: what they change.
 */
export function useStaging(project: Project, name: string) {
  const outer = useStudio();
  const toast = useToast();
  const [kept, setKept] = useState<readonly Edit[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const shown = useMemo(() => kept.reduce(withEdit, project), [kept, project]);
  const keep = useCallback(async ({ edits }: Change): Promise<Result> => {
    setKept((all) => [...all, ...edits]);
    return { ok: true };
  }, []);
  const studio = useMemo<Studio>(() => ({ ...outer, project: shown, save: keep, files: outer.files ?? outer }), [outer, shown, keep]);

  const save = async () => {
    if (kept.length === 0 || isSaving) return;
    setIsSaving(true);
    const saving = kept.length;
    const result = await outer.save({ edits: kept, label: WORDS.things.changesTo(name) });
    setIsSaving(false);
    // Those made while it was saving still wait.
    if (result.ok) return setKept((all) => all.slice(saving));
    // What the file says now shows once the page reads it again; what was kept stays to save once more.
    toast({ color: "error", message: result.conflict ? WORDS.conflict(result.error) : result.error });
  };
  // The last save, for the keys: the listener is added once while changes wait.
  const saveNow = useRef(save);
  saveNow.current = save;
  const isWaiting = kept.length > 0;
  useEffect(() => {
    if (!isWaiting) return;
    const stopGuard = guardLeaving(() => window.confirm(WORDS.things.leave(name)));
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    const keys = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "s" || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return;
      event.preventDefault();
      void saveNow.current();
    };
    window.addEventListener("beforeunload", ask);
    window.addEventListener("keydown", keys);
    return () => {
      stopGuard();
      window.removeEventListener("beforeunload", ask);
      window.removeEventListener("keydown", keys);
    };
  }, [isWaiting, name]);

  return { studio, shown, count: kept.length, isSaving, save: () => void save(), discard: () => setKept([]) };
}
