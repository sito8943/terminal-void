import { faExpand, faMagnifyingGlassMinus, faMagnifyingGlassPlus } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button, IconButton, Tooltip } from "@sito/ui";
import { WORDS } from "@/lang";
import { ZOOM_STEP } from "./constants";

interface PreviewZoomProps {
  zoom: number;
  onZoom: (zoom: (now: number) => number) => void;
  onFit: () => void;
}

/** Zoom out, how near the preview is (pressed, it fits again), zoom in and fit. */
export function PreviewZoom({ zoom, onZoom, onFit }: PreviewZoomProps) {
  const words = WORDS.map;
  return (
    <div className="layout-zoom">
      <Tooltip label={words.zoomOut}>
        <IconButton aria-label={words.zoomOut} icon={<FontAwesomeIcon icon={faMagnifyingGlassMinus} />} onClick={() => onZoom((now) => now / ZOOM_STEP)} />
      </Tooltip>
      <Button type="button" variant="text" className="toolbar__zoom" title={WORDS.layout.zoomHint} aria-label={WORDS.layout.zoomIs(Math.round(zoom * 100))} onClick={onFit}>
        {Math.round(zoom * 100)}%
      </Button>
      <Tooltip label={words.zoomIn}>
        <IconButton aria-label={words.zoomIn} icon={<FontAwesomeIcon icon={faMagnifyingGlassPlus} />} onClick={() => onZoom((now) => now * ZOOM_STEP)} />
      </Tooltip>
      <Tooltip label={words.fit}>
        <IconButton aria-label={words.fit} icon={<FontAwesomeIcon icon={faExpand} />} onClick={onFit} />
      </Tooltip>
    </div>
  );
}
