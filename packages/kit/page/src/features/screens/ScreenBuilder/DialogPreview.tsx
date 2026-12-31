import type { LayoutBreakpoint } from "@terminal-void/look";
import { WORDS } from "@/lang";
import { FRAMES } from "./constants";
import { PreviewStage } from "./PreviewStage";
import type { DialogView } from "./types";

interface DialogPreviewProps {
  breakpoint: LayoutBreakpoint;
  dialog: DialogView;
  /** The picture of the screen it opens over. */
  background: string | undefined;
  /** None when there is nothing to write of it. */
  onText: (() => void) | undefined;
}

/** A dialog of the game over a dimmed screen. Its buttons only show: they are the app's. */
export function DialogPreview({ breakpoint, dialog: { title, lines, buttons }, background, onText }: DialogPreviewProps) {
  const words = WORDS.layout;
  const { width, height } = FRAMES[breakpoint];
  const isTouch = breakpoint !== "desktop";
  return (
    <PreviewStage width={width} height={height} actions={null}>
      {(scale) => (
        <div
          className={`layout-frame layout-frame--${breakpoint}`}
          role="group"
          aria-label={words.preview(words.breakpoints[breakpoint])}
          style={{ width, height, transform: `scale(${scale})`, backgroundImage: background && `url(${JSON.stringify(background)})` }}
        >
          <div className="layout-column" />
          <div className="layout-backdrop">
            <div className={isTouch ? "layout-dialog layout-dialog--touch" : "layout-dialog"}>
              <button type="button" className="layout-dialog__text layout-hit" disabled={!onText} title={words.editTexts} onClick={onText}>
                <span className="layout-dialog__title">{title}</span>
                {lines.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </button>
              <ol>
                {buttons.map(({ label, detail }, i) => (
                  <li key={label}>
                    {!isTouch && <span aria-hidden="true">{i === 0 ? ">" : "\u00a0"} [{i + 1}] </span>}
                    {label}
                    <small>{detail}</small>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      )}
    </PreviewStage>
  );
}
