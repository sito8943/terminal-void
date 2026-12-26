import { faArrowRotateLeft, faArrowRotateRight } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { IconButton, Tooltip } from "@sito/ui";
import { useStudio } from "@/shared/hooks";
import { WORDS } from "@/lang";

const IS_MAC = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent);
const KEYS = IS_MAC ? { undo: "⌘Z", redo: "⇧⌘Z" } : { undo: "Ctrl+Z", redo: "Ctrl+Y" };

/** Take back the last change, or do again the last one taken back: for a canvas or a page. Their keys work on every page. */
export function UndoTools() {
  const { last, undo, next, redo } = useStudio();
  const tools = [
    { label: WORDS.undo(last?.label, KEYS.undo), icon: faArrowRotateLeft, isOff: last === undefined, run: undo },
    { label: WORDS.redo(next?.label, KEYS.redo), icon: faArrowRotateRight, isOff: next === undefined, run: redo },
  ];
  return tools.map(({ label, icon, isOff, run }) => (
    <Tooltip key={icon.iconName} label={label}>
      <IconButton aria-label={label} icon={<FontAwesomeIcon icon={icon} />} disabled={isOff} onClick={() => void run()} />
    </Tooltip>
  ));
}
