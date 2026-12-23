import { faExpand, faMagnifyingGlassMinus, faMagnifyingGlassPlus, faPlus } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { IconButton, Tooltip } from "@sito/ui";
import { useReactFlow, useStore } from "@xyflow/react";
import { SelectField } from "../../components";
import { WORDS } from "../../lang";
import { FIT } from "./constants";

interface ToolbarProps {
  /** Id and name of each one. */
  rooms: readonly (readonly [string, string])[];
  onGoTo: (id: string) => void;
  onAdd: () => void;
}

const wantsMotion = () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const motion = () => ({ duration: wantsMotion() ? 200 : 0 });

export function Toolbar({ rooms, onGoTo, onAdd }: ToolbarProps) {
  const words = WORDS.map;
  const flow = useReactFlow();
  const zoom = useStore((state) => state.transform[2]);
  const tools = [
    { label: words.zoomOut, icon: faMagnifyingGlassMinus, run: () => void flow.zoomOut(motion()) },
    { label: words.zoomIn, icon: faMagnifyingGlassPlus, run: () => void flow.zoomIn(motion()) },
    { label: words.fit, icon: faExpand, run: () => void flow.fitView({ ...FIT, ...motion() }) },
  ];
  return (
    <div className="toolbar">
      <Tooltip label={words.add}>
        <IconButton aria-label={words.add} color="primary" variant="submit" type="button" icon={<FontAwesomeIcon icon={faPlus} />} onClick={onAdd} />
      </Tooltip>
      <SelectField data-key="goto" label={words.goTo} isLabelHidden value="" options={[{ value: "", label: words.goTo }, ...rooms.map(([value, label]) => ({ value, label }))]} onChange={(id) => id && onGoTo(id)} />
      {tools.map(({ label, icon, run }) => (
        <Tooltip key={label} label={label}>
          <IconButton aria-label={label} icon={<FontAwesomeIcon icon={icon} />} onClick={run} />
        </Tooltip>
      ))}
      <span className="toolbar__zoom">{Math.round(zoom * 100)}%</span>
    </div>
  );
}
