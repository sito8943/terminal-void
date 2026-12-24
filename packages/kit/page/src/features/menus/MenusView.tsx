import { EmptyState, useToast } from "@sito/ui";
import type { CSSProperties } from "react";
import { ProblemNote, SelectField } from "@/shared/components";
import { OptionRow } from "@/features/menus/components/OptionRow";
import { useStudio } from "@/shared/hooks";
import { OPTION_GROUPS, WORDS } from "@/lang";
import { LOOK_FILE, problemsAt, type Menus, type ViewProps } from "@/shared/lib";

/** The game's own colors, for the samples. */
const colorsOf = ({ colors: { bg, accent } }: Menus) => ({ "--game-bg": bg, "--game-accent": accent }) as CSSProperties;

/** How the menus of the game look: icons, what is only in camp, and auto-save. */
export function MenusView({ project: { editing, problems } }: ViewProps) {
  const { save, reload } = useStudio();
  const toast = useToast();
  const { menus } = editing;
  const words = WORDS.menus;
  if (!menus) return <EmptyState title={words.broken} />;

  const change = async (path: string[], value: unknown, was: unknown, label: string) => {
    const result = await save({ edits: [{ file: LOOK_FILE, path, value, was }], label });
    if (result.ok) return;
    toast({ color: "error", message: result.conflict ? words.changed(result.error) : result.error });
    if (result.conflict) reload();
  };
  const setOption = (id: string, value: unknown, label: string) => void change(["options", id], value, menus.options?.[id] ?? null, label);
  const usual = typeof menus.options?.default === "string" ? menus.options.default : "text";

  // An option the engine adds later still shows.
  const known = OPTION_GROUPS.flatMap(([, names]) => Object.keys(names));
  const others = Object.keys(menus.icons).filter((id) => !known.includes(id));
  const groups = [...OPTION_GROUPS, [words.others, Object.fromEntries(others.map((id) => [id, id]))] as const];

  return (
    <div style={colorsOf(menus)}>
      <h2>{words.whole}</h2>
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
          onChange={(answer) => void change(["autoSave"], answer === "" ? null : answer === "true", menus.autoSave, words.autoSave)}
        />
      </div>
      {["options.default", "campOnly", "autoSave"]
        .flatMap((where) => problemsAt(problems, where))
        .map((problem) => (
          <ProblemNote key={problem.where + problem.message} problem={problem} />
        ))}
      {groups.map(([title, names]) => {
        const options = Object.entries(names).filter(([id]) => Object.hasOwn(menus.icons, id));
        if (options.length === 0) return null;
        return (
          <section key={title}>
            <h2>{title}</h2>
            {options.map(([id, name]) => (
              <OptionRow
                key={id}
                id={id}
                name={name}
                menus={menus}
                usual={usual}
                problems={problems}
                onOption={setOption}
                onCamp={(list, label) => void change(["campOnly"], list, menus.campOnly, label)}
              />
            ))}
          </section>
        );
      })}
    </div>
  );
}
