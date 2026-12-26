import { Button } from "@sito/ui";
import { open } from "@tauri-apps/plugin-dialog";
import { useEffect, useState } from "react";
import { newGameProblems, writeNewGame } from "@terminal-void/project";
import { NewGameForm, type NewGameAnswer, type NewGameInput } from "@/features/newGame";
import { asError, isEmptyFolder, isFree, newGameFolder, newGameRoot } from "../shared/lib/folder";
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
  /** An empty folder picked: the page to make a game in it. */
  const [empty, setEmpty] = useState<string>();
  /** A new game asked for: its name first, then where it goes. */
  const [isNaming, setNaming] = useState(false);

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
      if (await isEmptyFolder(root)) return setEmpty(root);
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

  /** Writes the game in `root` (from the empty folder, or asked for once it has a name) and opens it. */
  const create = (where: string | (() => Promise<string | undefined>)) => async (game: NewGameInput): Promise<NewGameAnswer> => {
    const problems = newGameProblems(game);
    if (Object.keys(problems).length > 0) return { ok: false, problems };
    try {
      const root = typeof where === "string" ? where : await where();
      // The dialog closed: the form stays as it was.
      if (root === undefined) return { ok: false };
      await writeNewGame(newGameFolder(root), game);
      await onOpen(root);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: asError(error).message };
    }
  };

  /** Asks where a named game goes: an empty folder, or one to make its own folder in. */
  const placeFor = (game: NewGameInput) => async () => {
    const near = recent[0];
    const picked = await open({ directory: true, multiple: false, title: WORDS.whereTo(game.name), defaultPath: near && parentOf(near) });
    if (typeof picked !== "string") return undefined;
    const root = await newGameRoot(picked, game.id);
    if (!(await isFree(root))) throw new Error(WORDS.taken(game.id, folderName(picked)));
    return root;
  };

  if (empty) return <NewGameForm folder={folderName(empty)} onCreate={create(empty)} onCancel={() => setEmpty(undefined)} />;
  if (isNaming) return <NewGameForm onCreate={(game) => create(placeFor(game))(game)} onCancel={() => setNaming(false)} />;

  return (
    <main className="start">
      <h1 className="start__title">{WORDS.title}</h1>
      <p>{WORDS.intro}</p>
      {recent.length === 0 && (
        <div className="start__actions">
          <Button variant="submit" color="primary" type="button" disabled={busy !== undefined} onClick={() => void pick()}>
            {WORDS.openOther}
          </Button>
          <Button variant="outlined" color="primary" type="button" disabled={busy !== undefined} onClick={() => setNaming(true)}>
            {WORDS.create}
          </Button>
        </div>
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
            <li>
              <button type="button" className="start__game start__game--new" disabled={busy !== undefined} onClick={() => setNaming(true)}>
                <span className="start__plus" aria-hidden="true">
                  ✦
                </span>
                {WORDS.create}
              </button>
            </li>
          </ul>
        </section>
      )}
    </main>
  );
}
