import { useToast } from "@sito/ui";
import { WORDS } from "@/lang";
import { changesSomething, type Edit } from "@/shared/lib";
import { useStudio } from "./useStudio";

/** Saves edits as one change, and says why when it can't. False: nothing was saved. */
export function useChange() {
  const { save, reload } = useStudio();
  const toast = useToast();
  return async (all: readonly Edit[], label: string): Promise<boolean> => {
    const edits = all.filter(changesSomething);
    if (edits.length === 0) return true;
    const result = await save({ edits, label });
    if (result.ok) return true;
    toast({ color: "error", message: result.conflict ? WORDS.conflict(result.error) : result.error });
    // Also puts a card of the map back where it was.
    reload();
    return false;
  };
}
