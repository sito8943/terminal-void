import { Button, useToast } from "@sito/ui";
import { useState } from "react";
import { PathBar } from "@/app/components/PathBar";
import { useHistoryShortcuts } from "@/app/hooks/useHistoryShortcuts";
import { useStudio } from "@/shared/hooks";
import { WORDS } from "@/lang";

/** Where one is and the way around, the page's own buttons (`slot`: Save and Discard), and the game itself. */
export function TopBar({ slot }: { slot: (element: HTMLElement | null) => void }) {
  const { play, playsInTab, undo, redo } = useStudio();
  useHistoryShortcuts(
    () => void undo(),
    () => void redo(),
  );
  const toast = useToast();
  const [opening, setOpening] = useState(false);

  const open = async () => {
    // Opened before asking: a browser only allows it right after the click.
    const tab = playsInTab ? window.open("about:blank", "_blank") : null;
    setOpening(true);
    try {
      const url = await play();
      if (url === undefined) return;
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
      <PathBar />
      <div className="topbar__slot" ref={slot} />
      <Button variant="submit" color="primary" type="button" loading={opening} loadingLabel={WORDS.opening} onClick={() => void open()}>
        {WORDS.open}
      </Button>
    </header>
  );
}
