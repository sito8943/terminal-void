import { useToast } from "@sito/ui";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { WORDS } from "@/lang";
import { withEdit, type Change, type Draft, type Project, type ReadProject, type Result, type StudioBackend } from "@/shared/lib";
import { keepAutoSave, readAutoSave } from "@/app/lib/autoSave";
import { keepLang, langOf, readLang } from "@/app/lib/langs";
import { StudioContext, type Studio } from "@/shared/providers/StudioContext";

/** `backend`: where the game's folder is. */
export function StudioProvider({ backend, children }: { backend: StudioBackend; children: ReactNode }) {
  const toast = useToast();
  const [read, setProject] = useState<ReadProject>();
  const [picked, setPicked] = useState(readLang);
  const [loadError, setLoadError] = useState<string>();
  const [history, setHistory] = useState<readonly Change[]>([]);
  // What was undone, to do again; a new change forgets it.
  const [future, setFuture] = useState<readonly Change[]>([]);
  const [drafts, setDrafts] = useState<Readonly<Record<string, Draft>>>({});
  const [autoSave, setAutoSaveState] = useState(readAutoSave);
  const setAutoSave = useCallback((isOn: boolean) => {
    keepAutoSave(isOn);
    setAutoSaveState(isOn);
  }, []);

  // Only the last answer counts: an older one may come later.
  const asked = useRef(0);
  const reload = useCallback(async () => {
    const mine = ++asked.current;
    try {
      const next = await backend.readProject();
      if (mine !== asked.current) return;
      setProject(next);
      setLoadError(undefined);
    } catch (error) {
      if (mine === asked.current) setLoadError(WORDS.loadFailed(error instanceof Error ? error.message : String(error)));
    }
  }, [backend]);
  useEffect(() => {
    void reload();
    return backend.onFilesChanged(() => void reload());
  }, [backend, reload]);

  // One at a time, in order: two changes to the same place would not see each other.
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const send = useCallback((change: Pick<Change, "edits">): Promise<Result> => {
    const result = queue.current.then(() => backend.applyEdits(change));
    queue.current = result;
    return result.then((done) => {
      if (done.ok) setProject((current) => current && change.edits.reduce(withEdit, current));
      return done;
    });
  }, [backend]);

  const save = useCallback(
    async (change: Change) => {
      const result = await send(change);
      if (result.ok) {
        setHistory((all) => [...all, change]);
        setFuture([]);
      }
      return result;
    },
    [send],
  );

  const last = history.at(-1);
  const undo = useCallback(async () => {
    if (!last) return;
    setHistory((all) => all.filter((change) => change !== last));
    const result = await send({ edits: last.edits.map((edit) => ({ ...edit, value: edit.was, was: edit.value })).toReversed() });
    if (result.ok) setFuture((all) => [...all, last]);
    toast(result.ok ? { color: "info", message: WORDS.undone(last.label) } : { color: "error", message: WORDS.undoFailed(result.error) });
  }, [last, send, toast]);

  const next = future.at(-1);
  const redo = useCallback(async () => {
    if (!next) return;
    setFuture((all) => all.filter((change) => change !== next));
    const result = await send(next);
    if (result.ok) setHistory((all) => [...all, next]);
    toast(result.ok ? { color: "info", message: WORDS.redone(next.label) } : { color: "error", message: WORDS.redoFailed(result.error) });
  }, [next, send, toast]);

  const changeDraft = useCallback<Studio["changeDraft"]>((key, change) => {
    setDrafts((all) => {
      const { [key]: draft, ...others } = all;
      const changed = change(draft);
      return changed ? { ...others, [key]: changed } : others;
    });
  }, []);

  const pickLang = useCallback((lang: string) => {
    keepLang(lang);
    setPicked(lang);
  }, []);
  const project = useMemo<Project | undefined>(() => read && { ...read, editing: { ...read.editing, lang: langOf(read.editing, picked) } }, [read, picked]);

  const hasDrafts = Object.keys(drafts).length > 0;
  useEffect(() => {
    if (!hasDrafts) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [hasDrafts]);

  // Its address changes with the file: read again now, not only when the folder's watcher says so (it may miss a folder it never saw).
  const { setPicture: writePicture } = backend;
  const setPicture = useMemo<Studio["setPicture"]>(
    () =>
      writePicture &&
      (async (kind, id, file) => {
        const result = await writePicture(kind, id, file);
        if (result.ok) await reload();
        return result;
      }),
    [writePicture, reload],
  );

  const { setSong: writeSong } = backend;
  const setSong = useMemo<Studio["setSong"]>(
    () =>
      writeSong &&
      (async (id, file) => {
        const result = await writeSong(id, file);
        if (result.ok) await reload();
        return result;
      }),
    [writeSong, reload],
  );

  const value = useMemo<Studio>(
    () => ({ project, pickLang, loadError, reload: () => void reload(), save, last, undo, next, redo, drafts, changeDraft, play: backend.play, playsInTab: backend.playsInTab, setPicture, setSong, autoSave, setAutoSave, leave: backend.leave, openLink: backend.openLink }),
    [project, pickLang, loadError, reload, save, last, undo, next, redo, drafts, changeDraft, backend, setPicture, setSong, autoSave, setAutoSave],
  );
  return <StudioContext value={value}>{children}</StudioContext>;
}
