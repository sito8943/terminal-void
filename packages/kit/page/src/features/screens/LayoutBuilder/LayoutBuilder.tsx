import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button } from "@sito/ui";
import { LAYOUT_BREAKPOINTS, type LayoutBreakpoint } from "@terminal-void/look";
import { useState } from "react";
import type { MenusActions } from "@/features/screens/hooks/useMenus";
import { colorsOf } from "@/features/screens/utils";
import { WORDS } from "@/lang";
import { ProblemNote, UndoTools } from "@/shared/components";
import { ChoiceField, InfoTip } from "@/shared/components/core";
import { problemsAt, type Menus, type Project } from "@/shared/lib";
import { BoxFields } from "./BoxFields";
import { Preview } from "./Preview";
import { menuPlaces, readLayout } from "./utils";
import { backgroundOf, linesOf, optionViewOf } from "./views";

interface LayoutBuilderProps {
  project: Project;
  menus: Menus;
  actions: MenusActions;
  onBack: () => void;
}

/** Where the app puts the groups of options on each width of screen, on a preview of the game, and how the game has them look. */
export function LayoutBuilder({ project, menus, actions, onBack }: LayoutBuilderProps) {
  const words = WORDS.layout;
  const [breakpoint, setBreakpoint] = useState<LayoutBreakpoint>("desktop");
  const layout = readLayout(menus.layout);
  const { listed, corners, pad } = menuPlaces(menus, breakpoint);

  return (
    <article className="layout-page" aria-label={words.title} style={colorsOf(menus.colors)}>
      <header className="layout-page__head">
        <Button variant="outlined" type="button" onClick={onBack}>
          <FontAwesomeIcon icon={faArrowLeft} />
          {WORDS.screens.back}
        </Button>
        <span className="field__head">
          <h1 className="detail__title">{words.title}</h1>
          <InfoTip text={words.about} />
        </span>
        <div className="layout-page__widths">
          <ChoiceField label={words.screen} value={breakpoint} options={LAYOUT_BREAKPOINTS.map((width) => ({ value: width, label: words.breakpoints[width] }))} onChange={(width) => setBreakpoint(width as LayoutBreakpoint)} />
          <InfoTip text={words.widths[breakpoint]} />
        </div>
        <div className="layout-page__tools">
          <UndoTools />
        </div>
      </header>
      <div className="layout-page__body">
        <Preview
          breakpoint={breakpoint}
          layout={layout}
          corners={corners}
          pad={pad}
          listed={listed}
          optionOf={(id) => optionViewOf(id, project, menus)}
          lines={linesOf(project)}
          title={words.panel}
          background={backgroundOf(project, menus)}
        />
        <aside className="layout-side">
          {problemsAt(project.problems, "layout").map((problem) => (
            <ProblemNote key={problem.where + problem.message} problem={problem} place />
          ))}
          <h2 className="field-group__label">{words.style}</h2>
          {(["corner", "button"] as const).map((part) => (
            <BoxFields key={part} name={words.boxes[part]} box={layout[part]} onBox={(box) => actions.setBox(part, box, words.changed(words.boxes[part]))} />
          ))}
        </aside>
      </div>
    </article>
  );
}
