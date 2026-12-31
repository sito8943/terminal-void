import type { LayoutBreakpoint, LayoutCorner, OptionLayout } from "@terminal-void/look";
import type { ReactNode } from "react";
import { WORDS } from "@/lang";
import { CornerGroup } from "./CornerGroup";
import { CORNER_ROWS, FRAMES } from "./constants";
import { PreviewList } from "./PreviewList";
import type { OptionView } from "./types";
import { useFit } from "./useFit";
import { useHeight } from "./useHeight";

interface PreviewProps {
  breakpoint: LayoutBreakpoint;
  layout: OptionLayout;
  corners: Readonly<Record<LayoutCorner, readonly string[]>>;
  /** The corner of the movement pad; none on screens without exits. */
  pad: LayoutCorner | undefined;
  /** The screen's options that stay in the list. */
  listed: readonly string[];
  optionOf: (id: string) => OptionView;
  lines: readonly string[];
  title: string;
  background: string | undefined;
  onOption: (id: string) => void;
  onBox: () => void;
  /** The title and the story; none when the screen has no texts to write. */
  onText: (() => void) | undefined;
  /** None when there is nothing of how it looks to change. */
  onBackground: (() => void) | undefined;
  backgroundLabel: string;
  /** A picture dropped on the background. */
  onDropPicture: ((file: File) => void) | undefined;
  /** What can be done with the background, shown over the preview. */
  actions: ReactNode;
}

/** A screen of the game at the size of a phone, tablet or computer, shrunk to fit: the text column, the panel, the prompt and the corners. */
export function Preview({ breakpoint, layout, corners, pad, listed, optionOf, lines, title, background, onOption, onBox, onText, onBackground, backgroundLabel, onDropPicture, actions }: PreviewProps) {
  const words = WORDS.layout;
  const { width, height } = FRAMES[breakpoint];
  const { ref, scale } = useFit(width, height);
  // As in the game, the text column leaves room for the corners.
  const [topRef, topHeight] = useHeight();
  const [bottomRef, bottomHeight] = useHeight();
  const rowRefs = { top: topRef, bottom: bottomRef };
  return (
    <div ref={ref} className="layout-stage">
      {/* The scaled frame keeps its full size for the page, so its place is made as small as it looks. */}
      <div className="layout-wrap" style={{ width: width * scale, height: height * scale }}>
        {/* Before the frame, so Tab reaches them next to the background. */}
        {actions}
        <div
          className={`layout-frame layout-frame--${breakpoint}`}
          role="group"
          aria-label={words.preview(words.breakpoints[breakpoint])}
          style={{ width, height, transform: `scale(${scale})`, backgroundImage: background && `url(${JSON.stringify(background)})` }}
        >
          {onBackground && (
            <button
              type="button"
              className="layout-behind layout-hit"
              aria-label={backgroundLabel}
              onClick={onBackground}
              onDragOver={onDropPicture && ((event) => event.preventDefault())}
              onDrop={
                onDropPicture &&
                ((event) => {
                  event.preventDefault();
                  const file = event.dataTransfer.files[0];
                  if (file) onDropPicture(file);
                })
              }
            />
          )}
          <div className="layout-column" style={{ paddingTop: topHeight || undefined, paddingBottom: bottomHeight || undefined }}>
            <div className="layout-history">
              {lines.length > 0 && (
                <button type="button" className="layout-text layout-hit" disabled={!onText} title={words.editTexts} onClick={onText}>
                  {lines.map((line) => (
                    <span key={line}>{line}</span>
                  ))}
                </button>
              )}
            </div>
            <section className="layout-panel">
              <h2>
                <button type="button" className="layout-title layout-hit" disabled={!onText} title={words.editTexts} onClick={onText}>
                  {title}
                </button>
              </h2>
              <PreviewList options={listed.map(optionOf)} isTouch={breakpoint !== "desktop"} onPick={onOption} />
            </section>
            <p className="layout-prompt" aria-hidden="true">
              &gt; <span />
            </p>
          </div>
          {CORNER_ROWS.map(({ edge, corners: sides }) => (
            <div key={edge} ref={sides.some((corner) => corners[corner].length > 0 || corner === pad) ? rowRefs[edge] : undefined} className={`layout-row layout-row--${edge}`}>
              {sides.map((corner) => (
                <CornerGroup key={corner} corner={corner} options={corners[corner].map(optionOf)} hasPad={corner === pad} optionOf={optionOf} layout={layout} onPick={onOption} onBox={onBox} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
