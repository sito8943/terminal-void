import { useToast } from "@sito/ui";
import { useState } from "react";
import { WORDS } from "@/lang";
import { useStudio } from "@/shared/hooks";
import type { ThingTable } from "@/shared/lib";

/** Putting or taking away the picture of one thing. `canChange` is false where pictures can't be written; the page shows the new one when its files change. */
export function usePicture(table: ThingTable, id: string) {
  const { setPicture } = useStudio();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const send = async (file: File | null) => {
    if (!setPicture || busy) return;
    setBusy(true);
    const result = await setPicture(table, id, file);
    setBusy(false);
    if (!result.ok) toast({ color: "error", message: WORDS.things.picture.failed(result.error) });
  };
  return { canChange: setPicture !== undefined, busy, put: (file: File) => send(file), remove: () => send(null) };
}
