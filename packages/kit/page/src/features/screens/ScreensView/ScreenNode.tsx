import { faHouse, faPlay } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Handle, type NodeProps } from "@xyflow/react";
import { memo } from "react";
import { WORDS } from "@/lang";
import { pathOf } from "@/shared/lib";
import { SHOWN_OPTIONS, SIDES, SIZES } from "./constants";
import type { CardOption, ScreenCard } from "./types";

const Option = ({ name, show, isWide, icon }: CardOption) => (
  <span className={isWide ? "screen-option screen-option--wide" : "screen-option"}>
    {show !== "text" && (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d={pathOf(icon)} />
      </svg>
    )}
    {show !== "icon" && <span>{name}</span>}
  </span>
);

/** A screen of the game: all the same size, what does not fit is cut. */
export const ScreenNode = memo(function ScreenNode({ id, data: { name, look, lines, texts, missing, options, about, flowName, isStart, isOpen, isNear, isFound }, selected }: NodeProps<ScreenCard>) {
  const { width, height } = SIZES[look];
  const words = WORDS.screens;
  const shown = options.slice(0, SHOWN_OPTIONS);
  const unwritten = Object.entries(missing);
  return (
    <div className={`screen-card screen-card--${look}${isOpen ? " screen-card--open" : ""}${selected && !isOpen ? " screen-card--picked" : ""}${isNear ? " screen-card--near" : ""}${isFound ? " screen-card--found" : ""}`} style={{ width, height }}>
      {flowName && <span className="screen-card__flow">{flowName}</span>}
      <strong className="screen-card__name">
        {id === "home" ? <FontAwesomeIcon icon={faHouse} /> : <span className="dot" />}
        <span>{name}</span>
        {isStart && (
          <span className="screen-card__start" title={words.starts}>
            <FontAwesomeIcon icon={faPlay} />
          </span>
        )}
      </strong>
      {unwritten.length > 0 && (
        <span className="screen-card__missing" title={words.missing(unwritten)}>
          {unwritten.map(([lang, count]) => `${lang} ${count}`).join(" · ")}
        </span>
      )}
      {look === "simple" ? (
        <div className="screen-card__body">
          <p>{lines[0] ?? about}</p>
          <span className="screen-card__counts">{[texts > 0 && words.textCount(texts), options.length > 0 && words.optionCount(options.length)].filter(Boolean).join(" · ")}</span>
        </div>
      ) : (
        <div className="screen-card__body screen-card__phone">
          <div className="screen-card__lines">
            {lines.length > 0 ? lines.map((line, i) => <p key={i}>{line}</p>) : <p className="screen-card__about">{about}</p>}
          </div>
          {options.length > 0 && (
            <div className="screen-card__options">
              {shown.map((option) => (
                <Option key={option.id} {...option} />
              ))}
              {options.length > shown.length && <span className="screen-option screen-option--more">+{options.length - shown.length}</span>}
            </div>
          )}
        </div>
      )}
      {SIDES.map((side) => (
        <Handle key={side} id={side} type="source" position={side} isConnectable={false} />
      ))}
    </div>
  );
});
