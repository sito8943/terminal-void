import { Button } from "@sito/ui";
import { useId, type KeyboardEvent } from "react";
import { useTextField } from "../hooks";
import { langName, placeOf, WORDS } from "../lang";
import { keyOf, problemsOfText, type Problem, type TextRow } from "../lib";
import { ProblemNote } from "./ProblemNote";

/** A text in one language. It is saved when the maker leaves it, or with Enter. */
export function TextField({ row, lang, problems }: { row: TextRow; lang: string; problems: readonly Problem[] }) {
  const { text, isList, conflict, write, store, saveMine, keepFile } = useTextField(row, lang);
  const notes = useId();
  const { id, label } = placeOf(row.path);
  const wrong = problemsOfText(problems, lang, row, WORDS.texts.missing);
  const hints = [row.blanks.length > 0 && WORDS.texts.fills(row.blanks), isList && WORDS.texts.onePerLine].filter(Boolean).join(". ");

  const onKeyDown = (event: KeyboardEvent) => {
    // In a list, Enter is the next line. While composing a character, it only accepts it.
    if (event.key !== "Enter" || event.nativeEvent.isComposing || (isList && !event.metaKey && !event.ctrlKey)) return;
    event.preventDefault();
    void store();
  };

  return (
    <div className="text-field">
      <textarea
        className="control control--text"
        data-key={keyOf(lang, row.path)}
        lang={lang}
        rows={isList ? Math.max(2, text.split("\n").length) : Math.max(1, Math.ceil(text.length / 60))}
        value={text}
        placeholder={WORDS.texts.empty}
        aria-label={[id, label, langName(lang)].filter(Boolean).join(", ")}
        aria-describedby={notes}
        aria-invalid={wrong.length > 0 || undefined}
        onChange={(event) => write(event.target.value)}
        onBlur={() => void store()}
        onKeyDown={onKeyDown}
      />
      <div id={notes}>
        {hints && <p className="hint">{hints}</p>}
        {wrong.map((problem) => (
          <ProblemNote key={problem.where + problem.message} problem={problem} />
        ))}
        {conflict !== undefined && <p className="note note--warning">{WORDS.texts.changedInFile(conflict)}</p>}
      </div>
      {conflict !== undefined && (
        <div className="text-field__choices">
          <Button size="sm" variant="submit" color="primary" type="button" onClick={() => void saveMine()}>
            {WORDS.texts.saveMine}
          </Button>
          <Button size="sm" variant="outlined" onClick={keepFile}>
            {WORDS.texts.keepFile}
          </Button>
        </div>
      )}
    </div>
  );
}
