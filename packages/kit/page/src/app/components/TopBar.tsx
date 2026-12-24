import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button, useToast } from "@sito/ui";
import { useState } from "react";
import { Link } from "@/shared/components";
import { useStudio } from "@/shared/hooks";
import { WORDS } from "@/lang";

/** Back to the list from a page of its own, what was saved last, undo, and the game itself. */
export function TopBar({ back }: { back?: { href: string; label: string } }) {
  const { last, undo, status, play, playsInTab } = useStudio();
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
      {back && (
        <Link className="topbar__back" href={back.href}>
          <FontAwesomeIcon icon={faArrowLeft} />
          {back.label}
        </Link>
      )}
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
