import { faExpand, faMagnifyingGlassMinus, faMagnifyingGlassPlus } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { IconButton, Tooltip } from "@sito/ui";
import { useReactFlow, useStore, type FitViewOptions } from "@xyflow/react";
import { WORDS } from "@/lang";
import { motion } from "./utils";

/** Zoom out, in, see all of it, and how near it is: for any canvas. */
export function ZoomTools({ fit }: { fit: FitViewOptions }) {
  const words = WORDS.map;
  const flow = useReactFlow();
  const zoom = useStore((state) => state.transform[2]);
  const tools = [
    { label: words.zoomOut, icon: faMagnifyingGlassMinus, run: () => void flow.zoomOut(motion()) },
    { label: words.zoomIn, icon: faMagnifyingGlassPlus, run: () => void flow.zoomIn(motion()) },
    { label: words.fit, icon: faExpand, run: () => void flow.fitView({ ...fit, ...motion() }) },
  ];
  return (
    <>
      {tools.map(({ label, icon, run }) => (
        <Tooltip key={label} label={label}>
          <IconButton aria-label={label} icon={<FontAwesomeIcon icon={icon} />} onClick={run} />
        </Tooltip>
      ))}
      <span className="toolbar__zoom">{Math.round(zoom * 100)}%</span>
    </>
  );
}
