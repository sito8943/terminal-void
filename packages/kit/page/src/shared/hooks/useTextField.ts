import { useToast } from "@sito/ui";
import { placeOf } from "@/lang";
import { fromField, isSame, keyOf, textEdit, toField, type TextRow, type TextValue } from "@/shared/lib";
import { useStudio } from "./useStudio";

/** One text in one language: what is written in its field, and saving it. */
export function useTextField({ path, values }: TextRow, lang: string, forceList = false) {
  const { project, drafts, changeDraft, save } = useStudio();
  const toast = useToast();
  const key = keyOf(lang, path);
  const draft = drafts[key];
  const saved = values[lang] ?? null;
  const isList = forceList || Object.values(values).some(Array.isArray);
  const { id, label } = placeOf(path);

  const send = async (text: string, was: TextValue | null) => {
    const value = fromField(text, isList);
    if (isSame(value, was) || (was === null && value.length === 0)) return changeDraft(key, () => undefined);
    const result = await save({ edits: [textEdit(project?.editing.texts ?? [], lang, path, value, was)], label: [id, label].filter(Boolean).join(", ") });
    if (result.ok) {
      // Written on while it was being saved: that is a new change.
      changeDraft(key, (now) => (now && now.text !== text ? { text: now.text, was: value } : undefined));
      return;
    }
    // The field itself shows both versions.
    if (result.conflict) changeDraft(key, (now) => ({ text: now?.text ?? text, was, now: (result.now ?? null) as TextValue | null }));
    else toast({ color: "error", message: result.error });
  };

  return {
    text: draft?.text ?? toField(saved),
    isList,
    /** What the file says, if it changed while the maker was writing. */
    conflict: draft?.now === undefined ? undefined : toField(draft.now),
    write: (text: string) => changeDraft(key, (now) => ({ was: saved, ...now, text })),
    store: () => (draft && draft.now === undefined ? send(draft.text, draft.was) : undefined),
    saveMine: () => {
      if (draft?.now === undefined) return;
      const { text, now } = draft;
      changeDraft(key, () => ({ text, was: now }));
      return send(text, now);
    },
    keepFile: () => changeDraft(key, () => undefined),
  };
}
