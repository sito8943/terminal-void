import { useToast } from "@sito/ui";
import { useState } from "react";
import { songId } from "@/features/screens/utils";
import { WORDS } from "@/lang";
import { useStudio } from "@/shared/hooks";

/** Writing a song file; `onSaved` gets its id. `canChange` is false where songs can't be written. */
export function useSongUpload(onSaved: (id: string) => void) {
  const { setSong } = useStudio();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const put = async (file: File) => {
    if (!setSong || busy) return;
    setBusy(true);
    const id = songId(file.name);
    const result = await setSong(id, file);
    setBusy(false);
    if (result.ok) onSaved(id);
    else toast({ color: "error", message: WORDS.screens.song.failed(result.error) });
  };
  return { canChange: setSong !== undefined, busy, put };
}
