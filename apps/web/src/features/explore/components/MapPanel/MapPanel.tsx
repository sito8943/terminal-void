import { useEffect, useRef } from "react";
import { TONE_BORDER, TONE_TEXT } from "@/shared/lib/tones";
import { OptionList } from "@/shared/components/OptionList";
import { MapWay } from "./MapWay";
import type { MapPanelProps } from "./types";

/** The map takes the whole screen: it scrolls on its own, starting where the hero is, and the options stay below. */
export function MapPanel({ view, map, hidden, selected, onChoose, onHover }: MapPanelProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [area, ...legend] = view.lines;

  useEffect(() => {
    const box = mapRef.current;
    if (!box) return;
    const here = box.querySelector("[aria-current]");
    if (here) here.scrollIntoView({ block: "center" });
    else box.scrollTop = 0;
  }, [area]);

  return (
    <section className={`mb-2 flex min-h-0 flex-1 flex-col border bg-bg/80 px-4 py-3 pointer-coarse:mb-0 pointer-coarse:px-3 ${TONE_BORDER[view.tone]}`}>
      <h1 className={`text-lg font-bold ${TONE_TEXT[view.tone]}`}>{area}</h1>
      {legend.map((line) => <p key={line} className="whitespace-pre-wrap font-mono text-dim">{line}</p>)}
      <div ref={mapRef} className="my-3 min-h-0 flex-1 space-y-6 overflow-y-auto font-mono">
        {map.map((way, i) => <MapWay key={i} way={way} />)}
      </div>
      <div className="shrink-0">
        <OptionList options={view.options} hidden={hidden} selected={selected} onChoose={onChoose} onHover={onHover} />
      </div>
    </section>
  );
}
