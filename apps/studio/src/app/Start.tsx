import { Button } from "@sito/ui";
import { open } from "@tauri-apps/plugin-dialog";
import { useEffect, useState } from "react";
import { asError } from "../shared/lib/folder";
import { folderName } from "../shared/lib/names";
import { cardOf, isGame, type GameCard } from "../shared/lib/game";
import { forgetRecent, parentOf, readRecent } from "../shared/lib/recent";
import { WORDS } from "../shared/lib/words";

/** Which game to open: a recent one, or a folder from the system's dialog. `onOpen` gets a folder that is a game. */
export function Start({ onOpen }: { onOpen: (root: string) => Promise<void> }) {
  const [recent, setRecent] = useState(readRecent);
  const [busy, setBusy] = useState<string>();
  const [problem, setProblem] = useState<string>();
  const [cards, setCards] = useState<Readonly<Record<string, GameCard | undefined>>>({});

  // Each game's name and icon, as its look.json says: until then, and without them, its folder's name.
  useEffect(() => {
    let live = true;
    void Promise.all(recent.map(async (root) => [root, await cardOf(root)] as const)).then((found) => {
      if (live) setCards(Object.fromEntries(found));
    });
    return () => {
      live = false;
    };
  }, [recent]);

  const tryOpen = async (root: string) => {
    setBusy(root);
    setProblem(undefined);
    try {
      if (await isGame(root)) return await onOpen(root);
      const name = folderName(root);
      if (recent.includes(root)) {
        forgetRecent(root);
        setRecent(readRecent());
        setProblem(WORDS.forgotten(name));
      } else setProblem(WORDS.notAGame(name));
    } catch (error) {
      setProblem(WORDS.failed(asError(error).message));
    } finally {
      setBusy(undefined);
    }
  };

  const pick = async () => {
    // Where the last game is, so the others next to it show without going up.
    const near = recent[0];
    const root = await open({ directory: true, multiple: false, title: WORDS.pick, defaultPath: near && parentOf(near) });
    if (typeof root === "string") await tryOpen(root);
  };

  return (
    <main className="start">
      <h1 className="start__title">{WORDS.title}</h1>
      <p>{WORDS.intro}</p>
      {recent.length === 0 && (
        <Button variant="submit" color="primary" type="button" disabled={busy !== undefined} onClick={() => void pick()}>
          {WORDS.openOther}
        </Button>
      )}
      {problem && (
        <p className="start__problem" role="alert">
          {problem}
        </p>
      )}
      {recent.length > 0 && (
        <section className="start__recent" aria-labelledby="recent-title">
          <h2 id="recent-title" className="start__subtitle">
            {WORDS.recent}
          </h2>
          <ul className="start__list">
            {recent.map((root) => {
              const card = cards[root];
              const name = card?.name ?? folderName(root);
              return (
                <li key={root}>
                  <button type="button" className="start__game" disabled={busy !== undefined} aria-busy={busy === root} onClick={() => void tryOpen(root)}>
                    <span className="start__name">{name}</span>
                    <span className="start__well" aria-hidden="true">
                      {card?.icon ? <img className="start__icon" src={card.icon} alt="" /> : name.charAt(0).toUpperCase()}
                    </span>
                    <span className="start__path" title={root}>
                      {root}
                    </span>
                  </button>
                </li>
              );
            })}
            <li>
              <button type="button" className="start__game start__game--new" disabled={busy !== undefined} onClick={() => void pick()}>
                <span className="start__plus" aria-hidden="true">
                  +
                </span>
                {WORDS.openOther}
              </button>
            </li>
          </ul>
        </section>
      )}
    </main>
  );
}
