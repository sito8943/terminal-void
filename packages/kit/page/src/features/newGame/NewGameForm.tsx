import { Button } from "@sito/ui";
import { useState, type FormEvent } from "react";
import { Switch, TextField } from "@/shared/components/core";
import { WORDS } from "@/lang";
import { idFrom } from "@/shared/lib/ids";
import type { NewGameAnswer, NewGameInput } from "./types";

interface NewGameFormProps {
  /** The empty folder's name: the first name and id suggested. None: where it goes is asked once it has a name (the desktop's start). */
  folder?: string;
  /** Writes the game; says what is wrong with the name or id, or why it failed. Nothing more happens here when it worked. */
  onCreate: (game: NewGameInput) => Promise<NewGameAnswer>;
  /** Where there is somewhere to go back to (the desktop's start). */
  onCancel?: () => void;
}

/** `my-game` of `My Game!`. */
const gameIdOf = (name: string) => idFrom(name, [], "game").replaceAll("_", "-");

/** Name and id of a game to make in an empty folder, or, without one, before asking where. Both studios show it: the Node one and the desktop one. */
export function NewGameForm({ folder, onCreate, onCancel }: NewGameFormProps) {
  const words = WORDS.newGame;
  const [name, setName] = useState(folder ?? "");
  // The id follows the name until the maker writes one.
  const [ownId, setOwnId] = useState<string>();
  const [prefab, setPrefab] = useState(false);
  const [answer, setAnswer] = useState<NewGameAnswer>({ ok: true });
  const [isBusy, setIsBusy] = useState(false);
  const id = ownId ?? gameIdOf(name);
  const problems = answer.ok ? {} : (answer.problems ?? {});

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setIsBusy(true);
    const next = await onCreate({ id, name: name.trim(), prefab });
    setAnswer(next);
    // When it worked, the studio comes in its place: it stays busy until then.
    if (!next.ok) setIsBusy(false);
  };

  return (
    <main className="new-game">
      <form className="new-game__form" onSubmit={(event) => void submit(event)}>
        <h1>{words.title}</h1>
        <p>{folder === undefined ? words.introNamed : words.intro(folder)}</p>
        <TextField label={words.name} hint={words.nameHint} error={problems.name} value={name} required onChange={(event) => setName(event.target.value)} />
        <TextField label={words.id} hint={words.idHint} error={problems.id} value={id} required spellCheck={false} onChange={(event) => setOwnId(event.target.value)} />
        <div>
          <Switch label={words.prefab} data-key="prefab" isOn={prefab} onChange={setPrefab} />
          <p className="hint">{words.prefabHint}</p>
        </div>
        {!answer.ok && answer.error && !answer.problems && (
          <p className="new-game__problem" role="alert">
            {words.failed(answer.error)}
          </p>
        )}
        <div className="new-game__actions">
          <Button variant="submit" color="primary" type="submit" disabled={isBusy} aria-busy={isBusy}>
            {isBusy ? words.creating : words.create}
          </Button>
          {onCancel && (
            <Button variant="outlined" type="button" disabled={isBusy} onClick={onCancel}>
              {words.back}
            </Button>
          )}
        </div>
      </form>
    </main>
  );
}
