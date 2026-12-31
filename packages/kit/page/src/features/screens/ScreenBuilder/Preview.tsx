import type { LayoutBreakpoint, LayoutCorner, OptionLayout } from "@terminal-void/look";
import { useRef, type ReactNode } from "react";
import { WORDS } from "@/lang";
import { CornerGroup } from "./CornerGroup";
import { CORNER_ROWS, FRAMES } from "./constants";
import { PreviewList } from "./PreviewList";
import { PreviewStage } from "./PreviewStage";
import type { AppPanel, OptionView } from "./types";
import { useCornerRoom } from "./useCornerRoom";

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
  /** The dark shade only behind the menu, not the whole column. */
  isMenuShade: boolean;
  /** What the app's own view puts in the panel; none for the other screens. */
  app: AppPanel | undefined;
  onRow: (text: readonly string[]) => void;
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
export function Preview({ breakpoint, layout, corners, pad, listed, optionOf, lines, title, background, isMenuShade, app, onRow, onOption, onBox, onText, onBackground, backgroundLabel, onDropPicture, actions }: PreviewProps) {
  const words = WORDS.layout;
  const { width, height } = FRAMES[breakpoint];
  // As in the game, the text column leaves room for the corners.
  const columnRef = useRef<HTMLDivElement>(null);
  const [topRef, topHeight] = useCornerRoom("top", columnRef);
  const [bottomRef, bottomHeight] = useCornerRoom("bottom", columnRef);
  const rowRefs = { top: topRef, bottom: bottomRef };
  return (
    <PreviewStage width={width} height={height} actions={actions}>
      {(scale) => (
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
          <div
            ref={columnRef}
            className={isMenuShade ? "layout-column layout-column--clear" : "layout-column"}
            // The shade of the menu reaches 16px past it, down into the room of the corners.
            style={{ paddingTop: topHeight || undefined, paddingBottom: isMenuShade ? Math.max(0, bottomHeight - 16) : bottomHeight || undefined }}
          >
            <div className="layout-history">
              {lines.length > 0 && (
                <button type="button" className="layout-text layout-hit" disabled={!onText} title={words.editTexts} onClick={onText}>
                  {lines.map((line) => (
                    <span key={line}>{line}</span>
                  ))}
                </button>
              )}
            </div>
            <div className="layout-menu">
              <section className="layout-panel">
                <h2>
                  <button type="button" className="layout-title layout-hit" disabled={!onText} title={words.editTexts} onClick={onText}>
                    {title}
                  </button>
                </h2>
                {app?.lines.map((line) => <p key={line}>{line}</p>)}
                <PreviewList rows={app?.rows} onRow={onRow} options={listed.map(optionOf)} isTouch={breakpoint !== "desktop"} onPick={onOption} />
                {app?.question && <p>{app.question}</p>}
              </section>
              <p className="layout-prompt" aria-hidden="true">
                &gt; <span />
              </p>
            </div>
          </div>
          {CORNER_ROWS.map(({ edge, corners: sides }) => (
            <div key={edge} ref={sides.some((corner) => corners[corner].length > 0 || corner === pad) ? rowRefs[edge] : undefined} className={`layout-row layout-row--${edge}`}>
              {sides.map((corner) => (
                <CornerGroup key={corner} corner={corner} options={corners[corner].map(optionOf)} hasPad={corner === pad} optionOf={optionOf} layout={layout} onPick={onOption} onBox={onBox} />
              ))}
            </div>
          ))}
        </div>
      )}
    </PreviewStage>
  );
}
