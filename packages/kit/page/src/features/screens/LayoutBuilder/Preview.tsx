import type { LayoutBreakpoint, LayoutCorner, OptionLayout } from "@terminal-void/look";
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
  /** The corner of the movement pad. */
  pad: LayoutCorner;
  /** The menu's options that stay in the list. */
  listed: readonly string[];
  optionOf: (id: string) => OptionView;
  lines: readonly string[];
  title: string;
  background: string | undefined;
}

/** The game's menu at the size of a phone, tablet or computer, shrunk to fit: the text column, the panel, the prompt and the corners. */
export function Preview({ breakpoint, layout, corners, pad, listed, optionOf, lines, title, background }: PreviewProps) {
  const { width, height } = FRAMES[breakpoint];
  const { ref, scale } = useFit(width, height);
  // As in the game, the text column leaves room for the corners.
  const [topRef, topHeight] = useHeight();
  const [bottomRef, bottomHeight] = useHeight();
  const rowRefs = { top: topRef, bottom: bottomRef };
  return (
    <div ref={ref} className="layout-stage">
      {/* The scaled frame keeps its full size for the page, so its place is made as small as it looks. */}
      <div style={{ width: width * scale, height: height * scale }}>
        <div
          className={`layout-frame layout-frame--${breakpoint}`}
          role="group"
          aria-label={WORDS.layout.preview(WORDS.layout.breakpoints[breakpoint])}
          style={{ width, height, transform: `scale(${scale})`, backgroundImage: background && `url(${JSON.stringify(background)})` }}
        >
          <div className="layout-column" style={{ paddingTop: topHeight || undefined, paddingBottom: bottomHeight || undefined }}>
            <div className="layout-history">
              {lines.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
            <section className="layout-panel">
              <h2>{title}</h2>
              <PreviewList options={listed.map(optionOf)} isTouch={breakpoint !== "desktop"} />
            </section>
            <p className="layout-prompt" aria-hidden="true">
              &gt; <span />
            </p>
          </div>
          {CORNER_ROWS.map(({ edge, corners: sides }) => (
            <div key={edge} ref={sides.some((corner) => corners[corner].length > 0 || corner === pad) ? rowRefs[edge] : undefined} className={`layout-row layout-row--${edge}`}>
              {sides.map((corner) => (
                <CornerGroup key={corner} corner={corner} options={corners[corner].map(optionOf)} hasPad={corner === pad} optionOf={optionOf} layout={layout} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
