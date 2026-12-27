import { useToast } from "@sito/ui";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { WORDS } from "@/lang";
import { useStudio } from "@/shared/hooks";
import { guardLeaving, isWriting, withEdit, type Change, type Edit, type Project, type Result } from "@/shared/lib";
import type { Studio } from "@/shared/providers/StudioContext";

/**
 * Changes kept on the page until `save`: the forms under `studio` show them at once and write nothing.
 * `save` writes them all as one change, in the order they were made, so undo takes them back together.
 * While some wait, leaving asks first, and Ctrl+S or ⌘S saves. Undo and redo take back the kept ones first, one change at a time,
 * then the saved ones. `name`: what they change.
 */
export function useStaging(project: Project, name: string) {
  const outer = useStudio();
  const toast = useToast();
  // One per change, so undo takes back what one field did; `undone`: taken back, to do again until a new change.
  const [kept, setKept] = useState<readonly Change[]>([]);
  const [undone, setUndone] = useState<readonly Change[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const edits = useMemo<readonly Edit[]>(() => kept.flatMap((change) => change.edits), [kept]);
  const shown = useMemo(() => edits.reduce(withEdit, project), [edits, project]);
  const keep = useCallback(async (change: Change): Promise<Result> => {
    setKept((all) => [...all, change]);
    setUndone([]);
    return { ok: true };
  }, []);
  const undo = useCallback(async () => {
    const last = kept.at(-1);
    if (!last) return outer.undo();
    setKept(kept.slice(0, -1));
    setUndone((all) => [...all, last]);
  }, [kept, outer]);
  const redo = useCallback(async () => {
    const next = undone.at(-1);
    if (!next) return kept.length === 0 ? outer.redo() : undefined;
    setUndone(undone.slice(0, -1));
    setKept((all) => [...all, next]);
  }, [undone, kept, outer]);
  const studio = useMemo<Studio>(
    () => ({
      ...outer,
      project: shown,
      save: keep,
      files: outer.files ?? outer,
      last: kept.at(-1) ?? outer.last,
      undo,
      // A saved change is done again only while nothing waits: it would go under what does.
      next: undone.at(-1) ?? (kept.length === 0 ? outer.next : undefined),
      redo,
    }),
    [outer, shown, keep, kept, undone, undo, redo],
  );

  const save = async () => {
    if (kept.length === 0 || isSaving) return;
    setIsSaving(true);
    const saving = kept.length;
    const result = await outer.save({ edits, label: WORDS.things.changesTo(name) });
    setIsSaving(false);
    // Those made while it was saving still wait.
    if (result.ok) {
      toast({ color: "success", message: WORDS.things.changesSaved(name) });
      setUndone([]);
      return setKept((all) => all.slice(saving));
    }
    // What the file says now shows once the page reads it again; what was kept stays to save once more.
    toast({ color: "error", message: result.conflict ? WORDS.conflict(result.error) : result.error });
  };
  // The last save, undo and redo, for the keys: the listeners are added once while changes wait.
  const saveNow = useRef(save);
  saveNow.current = save;
  const history = useRef({ undo, redo });
  history.current = { undo, redo };
  const hasOwn = kept.length > 0 || undone.length > 0;
  useEffect(() => {
    if (!hasOwn) return;
    // Before the studio's own keys (those take back saved changes): what waits here goes first. Not while writing.
    const keys = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (!(event.metaKey || event.ctrlKey) || event.altKey || isWriting(event.target)) return;
      const isRedo = (key === "z" && event.shiftKey) || (key === "y" && event.ctrlKey && !event.shiftKey);
      if (key === "z" && !event.shiftKey) void history.current.undo();
      else if (isRedo) void history.current.redo();
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", keys, true);
    return () => window.removeEventListener("keydown", keys, true);
  }, [hasOwn]);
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

  const discard = () => {
    setKept([]);
    setUndone([]);
  };
  return { studio, shown, count: edits.length, isSaving, save: () => void save(), discard };
}
