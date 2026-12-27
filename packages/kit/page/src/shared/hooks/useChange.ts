import { useToast } from "@sito/ui";
import { WORDS } from "@/lang";
import { changesSomething, type Edit } from "@/shared/lib";
import { useStudio } from "./useStudio";

interface ChangeOptions {
  /** Says it was saved (the label), for what the maker did on purpose: adding, deleting, importing. Fields that save on their own stay quiet. */
  tell?: boolean;
}

/** Saves edits as one change, and says why when it can't. False: nothing was saved. */
export function useChange() {
  const { save, reload } = useStudio();
  const toast = useToast();
  return async (all: readonly Edit[], label: string, { tell = false }: ChangeOptions = {}): Promise<boolean> => {
    const edits = all.filter(changesSomething);
    if (edits.length === 0) return true;
    const result = await save({ edits, label });
    if (result.ok) {
      if (tell) toast({ color: "success", message: label });
      return true;
    }
    toast({ color: "error", message: result.conflict ? WORDS.conflict(result.error) : result.error });
    // Also puts a card of the map back where it was.
    reload();
    return false;
  };
}
