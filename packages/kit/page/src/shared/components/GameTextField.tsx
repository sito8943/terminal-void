import { Button } from "@sito/ui";
import type { KeyboardEvent } from "react";
import { useTextField } from "@/shared/hooks";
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
        hint={[original !== "" && WORDS.langs.original(langName(mainLang ?? ""), original), row.blanks.length > 0 && WORDS.texts.fills(row.blanks), isList && WORDS.texts.onePerLine].filter(Boolean).join(". ")}
        error={said("error").join(" ")}
        warning={warnings.join(" ")}
        data-key={keyOf(lang, row.path)}
        lang={lang}
        rows={isList ? Math.max(2, text.split("\n").length) : Math.max(1, Math.ceil(text.length / 60))}
        value={text}
        placeholder={placeholder}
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
