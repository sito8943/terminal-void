import { Button } from "@sito/ui";
import { open } from "@tauri-apps/plugin-dialog";
import { useState } from "react";
import { asError } from "../shared/lib/folder";
import { folderName } from "../shared/lib/backend";
import { isGame } from "../shared/lib/game";
import { readLast } from "../shared/lib/last";
import { WORDS } from "../shared/lib/words";

/** Which game to open: the last one, or another folder. `onOpen` gets a folder that is a game. */
export function Start({ onOpen }: { onOpen: (root: string) => Promise<void> }) {
  const [last] = useState(readLast);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();

  const tryOpen = async (root: string) => {
    setBusy(true);
    setProblem(undefined);
    try {
      if (await isGame(root)) await onOpen(root);
      else setProblem(WORDS.notAGame(folderName(root)));
    } catch (error) {
      setProblem(WORDS.failed(asError(error).message));
    } finally {
      setBusy(false);
    }
  };

  const pick = async () => {
    const root = await open({ directory: true, multiple: false, title: WORDS.pick, defaultPath: last });
    if (typeof root === "string") await tryOpen(root);
  };

  return (
    <main className="start">
      <h1 className="start__title">{WORDS.title}</h1>
      <p>{WORDS.intro}</p>
      <div className="start__actions">
        {last && (
          <Button variant="submit" color="primary" type="button" loading={busy} loadingLabel={WORDS.opening} onClick={() => void tryOpen(last)}>
            {WORDS.openLast(folderName(last))}
          </Button>
        )}
        <Button variant={last ? "outlined" : "submit"} color={last ? undefined : "primary"} type="button" disabled={busy} onClick={() => void pick()}>
          {WORDS.openOther}
        </Button>
      </div>
      {problem && (
        <p className="start__problem" role="alert">
          {problem}
        </p>
      )}
    </main>
  );
}
