import { useStudio } from "@/shared/hooks";
import type { TextRow } from "@/shared/lib";
import { GameTextField } from "./GameTextField";

interface GameTextProps {
  row: TextRow;
  /** What the text is, when nothing around it says so. */
  label?: string;
  /** What players read while it is empty. */
  placeholder?: string;
  /** It is a list of lines, one per row, even before it has any. */
  isList?: boolean;
}

/** A text of the game, in the language picked in the sidebar. */
export function GameText({ row, label, placeholder, isList }: GameTextProps) {
  const { project } = useStudio();
  if (!project || project.editing.lang === null) return null;
  const { lang, mainLang } = project.editing;
  return <GameTextField key={lang} row={row} label={label} lang={lang} mainLang={mainLang} problems={project.problems} placeholder={placeholder} isListed={isList} />;
}
