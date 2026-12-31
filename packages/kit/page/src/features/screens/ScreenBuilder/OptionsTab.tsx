import { Button } from "@sito/ui";
import { OptionRow } from "@/features/screens/components/OptionRow";
import type { MenusActions } from "@/features/screens/hooks/useMenus";
import { appLabel, labelKeysOf } from "@/features/screens/utils";
import { optionName, WORDS } from "@/lang";
import { InfoTip } from "@/shared/components/core";
import { FieldGroup, GameText } from "@/shared/components";
import type { Menus, Project, TextRow } from "@/shared/lib";

interface OptionsTabProps {
  project: Project;
  menus: Menus;
  actions: MenusActions;
  /** The options of the screen that the game has. */
  options: readonly string[];
  /** The labels of the screen's buttons, as the game writes them. */
  labels: readonly TextRow[];
  /** The one picked in the preview. */
  picked: string | undefined;
  /** The options that stand in a corner at the width shown. */
  cornered: readonly string[];
  onButtonLook: () => void;
  /** What to know of an option in this game; `isOff`: it never shows. */
  notes: Readonly<Record<string, { text: string; isOff: boolean } | undefined>>;
}

/** The screen's options as cards, one under the other, then the labels of its other buttons. */
export function OptionsTab({ project, menus, actions, options, labels, picked, cornered, onButtonLook, notes }: OptionsTabProps) {
  const words = WORDS.screens;
  const { lang } = project.editing;
  // An option's label is written in its own card; the labels of no option of the screen stay in a list of their own.
  const labelsOf = (id: string) => labelKeysOf(id).flatMap((key) => labels.filter(({ path }) => path.at(-1) === key));
  const inCards = new Set(options.flatMap(labelsOf));
  const others = labels.filter((row) => !inCards.has(row));
  return (
    <>
      {options.length > 0 && (
        <FieldGroup label={words.options} info={WORDS.menus.icon.hint}>
          <div className="option-grid">
            {options.map((id) => {
              const own = labelsOf(id);
              const now = own[0]?.values[lang ?? ""];
              const note = notes[id];
              const classes = ["screen-panel__option", id === picked && "screen-panel__option--picked", note?.isOff && "screen-panel__option--off"];
              return (
                <div key={id} className={classes.filter(Boolean).join(" ")} data-card={id} tabIndex={-1}>
                  {note && (
                    <span className="field__head">
                      <span className="hint">{optionName(id)}</span>
                      <InfoTip text={note.text} />
                    </span>
                  )}
                  <OptionRow
                    id={id}
                    name={optionName(id)}
                    menus={menus}
                    usual={actions.usual}
                    problems={project.problems}
                    picture={project.editing.pictures.icons?.[id]}
                    onOption={actions.setOption}
                    onCamp={actions.setCamp}
                    onHidden={actions.setHidden}
                    says={typeof now === "string" && now !== "" ? now : appLabel(labelKeysOf(id)[0] ?? id, lang)}
                    text={
                      own.length > 0 &&
                      own.map((row) => {
                        const key = row.path.at(-1) ?? "";
                        return <GameText key={key} row={row} placeholder={appLabel(key, lang)} />;
                      })
                    }
                  />
                  {id === picked && cornered.includes(id) && (
                    <Button type="button" variant="text" onClick={onButtonLook}>
                      {WORDS.layout.buttonLook}
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        </FieldGroup>
      )}
      {others.length > 0 && (
        <FieldGroup label={words.labels} info={words.labelsHint}>
          {others.map((row) => {
            const key = row.path.at(-1) ?? "";
            return <GameText key={key} row={row} label={appLabel(key, "en") ?? key} placeholder={appLabel(key, lang)} />;
          })}
        </FieldGroup>
      )}
    </>
  );
}
