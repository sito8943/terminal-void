import type { MenusActions } from "@/features/screens/hooks/useMenus";
import { WORDS } from "@/lang";
import { ProblemNote } from "@/shared/components";
import { InfoTip } from "@/shared/components/core";
import { problemsAt, type Menus, type Problem } from "@/shared/lib";
import { BoxFields } from "./BoxFields";
import type { BoxPart } from "./types";
import { readLayout } from "./utils";

interface CornersTabProps {
  menus: Menus;
  actions: MenusActions;
  problems: readonly Problem[];
  /** The part picked in the preview. */
  picked: BoxPart | undefined;
}

/** How the groups in the corners look, on every screen. */
export function CornersTab({ menus, actions, problems, picked }: CornersTabProps) {
  const words = WORDS.layout;
  const layout = readLayout(menus.layout);
  return (
    <>
      <span className="field__head">
        <span className="field-group__label">{words.everywhere}</span>
        <InfoTip text={words.about} />
      </span>
      {problemsAt(problems, "layout").map((problem) => (
        <ProblemNote key={problem.where + problem.message} problem={problem} place />
      ))}
      {(["corner", "button"] as const).map((part) => (
        <div key={part} className={part === picked ? "builder__box builder__box--picked" : "builder__box"} data-box={part} tabIndex={-1}>
          <BoxFields name={words.boxes[part]} box={layout[part]} onBox={(box) => actions.setBox(part, box, words.changed(words.boxes[part]))} />
        </div>
      ))}
    </>
  );
}
