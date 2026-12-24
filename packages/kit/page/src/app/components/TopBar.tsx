import { Button, useToast } from "@sito/ui";
import { useState } from "react";
import { useStudio } from "@/shared/hooks";
import { WORDS } from "@/lang";
import { startGame } from "@/shared/lib";

/** What was saved last, undo, and the game itself. */
export function TopBar() {
  const { last, undo, status } = useStudio();
  const toast = useToast();
  const [opening, setOpening] = useState(false);

  const open = async () => {
    // Opened before asking: a browser only allows it right after the click.
    const tab = window.open("about:blank", "_blank");
    setOpening(true);
    try {
      const url = await startGame();
      if (tab) tab.location.href = url;
      else toast({ color: "info", message: WORDS.gameAt(url) });
    } catch (error) {
      tab?.close();
      toast({ color: "error", message: WORDS.openFailed(error instanceof Error ? error.message : String(error)) });
    } finally {
      setOpening(false);
    }
  };

  return (
    <header className="topbar">
      <p className="topbar__status" role="status">
        {status}
      </p>
      <Button variant="outlined" disabled={!last} title={last && WORDS.undoWhat(last.label)} onClick={() => void undo()}>
        {WORDS.undo}
      </Button>
      <Button variant="submit" color="primary" type="button" loading={opening} loadingLabel={WORDS.opening} onClick={() => void open()}>
        {WORDS.open}
      </Button>
    </header>
  );
}
