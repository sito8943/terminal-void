import { Button } from "@sito/ui";
import { LABELS_AT } from "@/features/screens/utils";
import { langName, WORDS } from "@/lang";
import { FieldGroup } from "@/shared/components";
import type { TextRow } from "@/shared/lib";
import { Texts } from "./Texts";

interface TextsTabProps {
  /** All the texts of the screen. */
  rows: readonly TextRow[];
  /** By language, how many nobody wrote yet. */
  unwritten: readonly (readonly [string, number])[];
  onWrite: (lang: string) => void;
}

/** What the screen says, and what is still to be written. */
export function TextsTab({ rows, unwritten, onWrite }: TextsTabProps) {
  const words = WORDS.screens;
  const story = rows.filter(({ path }) => path[0] === "story");
  const texts = rows.filter(({ path }) => path[0] === "words" && !LABELS_AT.every((key, i) => path[i] === key));
  const things = rows.filter(({ path }) => path[0] === "content");
  return (
    <>
      {unwritten.length > 0 && (
        <FieldGroup label={words.missingTitle}>
          <ul className="screen-panel__links screen-panel__missing">
            {unwritten.map(([lang, count]) => (
              <li key={lang}>
                <span>{words.missingIn(langName(lang), count)}</span>
                <Button variant="outlined" onClick={() => onWrite(lang)}>
                  {words.writeThem}
                </Button>
              </li>
            ))}
          </ul>
        </FieldGroup>
      )}
      <Texts title={words.story} rows={story} />
      <Texts title={words.texts} rows={texts} />
      <Texts title={words.thingTexts} rows={things} />
    </>
  );
}
