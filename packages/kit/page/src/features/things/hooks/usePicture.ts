import { useToast } from "@sito/ui";
import { useState } from "react";
import { WORDS } from "@/lang";
import { useStudio } from "@/shared/hooks";
import type { PictureKind } from "@/shared/lib";
import { shrinkPicture } from "@/features/things/lib/pictures";

/** Putting or taking away the picture of one thing. `canChange` is false where pictures can't be written; once written, the page reads the game again and shows the new one. */
export function usePicture(table: PictureKind, id: string) {
  const { setPicture } = useStudio();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const send = async (file: File | null) => {
    if (!setPicture || busy) return;
    setBusy(true);
    // As small as the game shows it, so the game stays light.
    const result = await setPicture(table, id, file && (await shrinkPicture(file, table)));
    setBusy(false);
    const words = WORDS.things.picture;
    toast(result.ok ? { color: "success", message: file ? words.saved : words.removed } : { color: "error", message: words.failed(result.error) });
  };
  return { canChange: setPicture !== undefined, busy, put: (file: File) => send(file), remove: () => send(null) };
}
