import { ProblemNote, SelectField } from "@/shared/components";
import type { MenusActions } from "@/features/screens/hooks/useMenus";
import { WORDS } from "@/lang";
import { problemsAt, type Menus, type Problem } from "@/shared/lib";

interface WholeGameProps {
  menus: Menus;
  actions: MenusActions;
  problems: readonly Problem[];
}

/** How the options show everywhere, and auto-save. */
export function WholeGame({ menus, actions: { usual, setOption, setAutoSave }, problems }: WholeGameProps) {
  const words = WORDS.menus;
  return (
    <>
      <div className="settings">
        <SelectField
          label={words.show}
          data-key="default"
          value={usual}
          options={Object.entries(words.shows)
            .filter(([way]) => way !== "icon" || usual === "icon")
            .map(([value, label]) => ({ value, label }))}
          onChange={(way) => setOption("default", way, words.show)}
        />
        <SelectField
          label={words.autoSave}
          data-key="autoSave"
          value={menus.autoSave === null ? "" : String(menus.autoSave)}
          // Said one by one: an object would put them in another order.
          options={(["", "true", "false"] as const).map((answer) => ({ value: answer, label: words.autoSaves[answer] }))}
          onChange={(answer) => setAutoSave(answer === "" ? null : answer === "true")}
        />
      </div>
      {["options.default", "campOnly", "hiddenOptions", "autoSave"]
        .flatMap((where) => problemsAt(problems, where))
        .map((problem) => (
          <ProblemNote key={problem.where + problem.message} problem={problem} />
        ))}
    </>
  );
}
