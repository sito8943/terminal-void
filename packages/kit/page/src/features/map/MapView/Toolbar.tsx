import { faPlus } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { IconButton, Tooltip } from "@sito/ui";
import { SelectField } from "@/shared/components";
import { WORDS } from "@/lang";
import { FIT } from "./constants";
import { UndoTools } from "./UndoTools";
import { ZoomTools } from "./ZoomTools";

interface ToolbarProps {
  /** Id and name of each one. */
  rooms: readonly (readonly [string, string])[];
  onGoTo: (id: string) => void;
  onAdd: () => void;
}

export function Toolbar({ rooms, onGoTo, onAdd }: ToolbarProps) {
  const words = WORDS.map;
  return (
    <div className="toolbar">
      <Tooltip label={words.add}>
        <IconButton aria-label={words.add} color="primary" variant="submit" type="button" icon={<FontAwesomeIcon icon={faPlus} />} onClick={onAdd} />
      </Tooltip>
      <SelectField data-key="goto" label={words.goTo} isLabelHidden value="" options={[{ value: "", label: words.goTo }, ...rooms.map(([value, label]) => ({ value, label }))]} onChange={(id) => id && onGoTo(id)} />
      <UndoTools />
      <ZoomTools fit={FIT} />
    </div>
  );
}
