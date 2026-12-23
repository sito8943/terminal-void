import { Button, useToast } from "@sito/ui";
import { useState } from "react";
import { usePlace, useStudio } from "../hooks";
import { WORDS } from "../lang";
import { startGame, type ViewId } from "../lib";
import { Count } from "./Count";

const VIEW_IDS = Object.keys(WORDS.views) as ViewId[];

export function Header() {
  const { project, last, undo, status } = useStudio();
  const { view } = usePlace();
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
    <header className="header">
      <h1 className="header__name">{project?.name}</h1>
      <nav className="tabs" aria-label={WORDS.parts}>
        {VIEW_IDS.map((id) => (
          <a key={id} className="tabs__tab" href={`#${id}`} aria-current={id === view ? "page" : undefined}>
            {WORDS.views[id]}
            {id === "checker" && <Count of={project?.problems.length ?? 0} />}
          </a>
        ))}
      </nav>
      <div className="header__actions">
        <Button variant="outlined" disabled={!last} title={last && WORDS.undoWhat(last.label)} onClick={() => void undo()}>
          {WORDS.undo}
        </Button>
        <Button variant="submit" color="primary" type="button" loading={opening} loadingLabel={WORDS.opening} onClick={() => void open()}>
          {WORDS.open}
        </Button>
      </div>
      <p className="header__status" role="status">
        {status}
      </p>
    </header>
  );
}
