import { Button } from "@sito/ui";
import { blanksAt, blankValuesAt } from "@terminal-void/loader";
import { useRef, type KeyboardEvent } from "react";
import { useStudio, useTextField } from "@/shared/hooks";
import { langName, placeOf, WORDS } from "@/lang";
import { keyOf, problemsOfText, toField, type Problem, type TextRow } from "@/shared/lib";
import { TextAreaField } from "./core";

interface GameTextFieldProps {
  row: TextRow;
  label: string | undefined;
  lang: string;
  mainLang: string | null;
  problems: readonly Problem[];
  /** What players read while it is empty; "nothing yet" when undefined. */
  placeholder?: string;
}

/** It is saved when the maker leaves it, or with Enter. */
export function GameTextField({ row, label: what, lang, mainLang, problems, placeholder = WORDS.texts.empty }: GameTextFieldProps) {
  const { text, isList, conflict, write, store, saveMine, keepFile } = useTextField(row, lang);
  const { project } = useStudio();
  const field = useRef<HTMLTextAreaElement>(null);
  // What each number blank says now, from the game's data: the maker writes {turns}, not 3.
  const data = project?.editing.data;
  const values = data ? blankValuesAt(row.path, data) : {};
  // From the data as it is now: a text just added, or a number just set, has its blanks at once.
  const blanks = data ? [...new Set([...row.blanks, ...blanksAt(row.path, data)])] : row.blanks;
  const valueOf = (blank: string) => (values[blank] === undefined ? undefined : String(values[blank]));
  /** Writes the blank where the cursor is, and keeps writing after it. */
  const put = (blank: string) => {
    const box = field.current;
    const [start, end] = box ? [box.selectionStart, box.selectionEnd] : [text.length, text.length];
    const at = start + blank.length + 2;
    write(`${text.slice(0, start)}{${blank}}${text.slice(end)}`);
    requestAnimationFrame(() => box?.setSelectionRange(at, at));
  };
  const { id, label } = placeOf(row.path);
  const wrong = problemsOfText(problems, lang, row, WORDS.texts.missing);
  const said = (level: Problem["level"]) => wrong.filter((problem) => problem.level === level).map(({ message }) => message);
  // What players read in the main language, to translate it.
  const original = mainLang === lang ? "" : toField(row.values[mainLang ?? ""]);
  const warnings = [...said("warning"), ...(conflict === undefined ? [] : [WORDS.texts.changedInFile(conflict)])];

  const onKeyDown = (event: KeyboardEvent) => {
    // In a list, Enter is the next line. While composing a character, it only accepts it.
    if (event.key !== "Enter" || event.nativeEvent.isComposing || (isList && !event.metaKey && !event.ctrlKey)) return;
    event.preventDefault();
    void store();
  };

  return (
    <div className="game-text">
      <TextAreaField
        label={what ?? [id, label].filter(Boolean).join(", ")}
        isLabelHidden={what === undefined}
        hint={[original !== "" && WORDS.langs.original(langName(mainLang ?? ""), original), isList && WORDS.texts.onePerLine].filter(Boolean).join(". ")}
        error={said("error").join(" ")}
        warning={warnings.join(" ")}
        ref={field}
        data-key={keyOf(lang, row.path)}
        lang={lang}
        rows={isList ? Math.max(2, text.split("\n").length) : Math.max(1, Math.ceil(text.length / 60))}
        value={text}
        placeholder={placeholder}
        onChange={(event) => write(event.target.value)}
        onBlur={() => void store()}
        onKeyDown={onKeyDown}
      />
      {blanks.length > 0 && (
        <div className="game-text__blanks" aria-label={WORDS.texts.fills}>
          <span className="hint">{WORDS.texts.fills}</span>
          {blanks.map((blank) => (
            <button
              key={blank}
              type="button"
              className="game-text__blank"
              title={WORDS.texts.putBlank(blank, valueOf(blank))}
              // The field keeps the cursor: it is saved when the maker leaves it.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => put(blank)}
            >
              <code>{`{${blank}}`}</code>
              {valueOf(blank) !== undefined && <span className="game-text__value">{valueOf(blank)}</span>}
            </button>
          ))}
        </div>
      )}
      {conflict !== undefined && (
        <div className="game-text__choices">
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
