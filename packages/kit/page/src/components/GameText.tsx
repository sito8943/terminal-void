import { Button } from "@sito/ui";
import type { KeyboardEvent } from "react";
import { useTextField } from "../hooks";
import { langName, placeOf, WORDS } from "../lang";
import { keyOf, problemsOfText, type Problem, type TextRow } from "../lib";
import { TextAreaField } from "./core";

interface GameTextProps {
  row: TextRow;
  lang: string;
  problems: readonly Problem[];
  /** Shows the language as its label. */
  hasLabel?: boolean;
  /** What the text is, when nothing around it says so. */
  label?: string;
}

/** A text of the game in one language. It is saved when the maker leaves it, or with Enter. */
export function GameText({ row, lang, problems, hasLabel = false, label: what }: GameTextProps) {
  const { text, isList, conflict, write, store, saveMine, keepFile } = useTextField(row, lang);
  const { id, label } = placeOf(row.path);
  const wrong = problemsOfText(problems, lang, row, WORDS.texts.missing);
  const said = (level: Problem["level"]) => wrong.filter((problem) => problem.level === level).map(({ message }) => message);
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
        label={hasLabel ? [what, langName(lang)].filter(Boolean).join(", ") : [id, label, langName(lang)].filter(Boolean).join(", ")}
        isLabelHidden={!hasLabel}
        hint={[row.blanks.length > 0 && WORDS.texts.fills(row.blanks), isList && WORDS.texts.onePerLine].filter(Boolean).join(". ")}
        error={said("error").join(" ")}
        warning={warnings.join(" ")}
        data-key={keyOf(lang, row.path)}
        lang={lang}
        rows={isList ? Math.max(2, text.split("\n").length) : Math.max(1, Math.ceil(text.length / 60))}
        value={text}
        placeholder={WORDS.texts.empty}
        onChange={(event) => write(event.target.value)}
        onBlur={() => void store()}
        onKeyDown={onKeyDown}
      />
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
