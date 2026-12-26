import { faBolt } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button } from "@sito/ui";
import { Fragment, useEffect, useState } from "react";
import { GameText, Link, SidePanel } from "@/shared/components";
import { OptionRow } from "@/features/screens/components/OptionRow";
import type { MenusActions } from "@/features/screens/hooks/useMenus";
import type { Screen } from "@/features/screens/types";
import { screensTo } from "@/features/screens/utils";
import { langName, optionName, placeOf, WORDS } from "@/lang";
import { useStudio } from "@/shared/hooks/useStudio";
import { addressOf, isMissing, keyOf, type Project, type TextRow } from "@/shared/lib";
import { missingOf, nameOf, rowsOn } from "./utils";

interface ScreenPanelProps {
  screen: Screen;
  project: Project;
  actions: MenusActions | undefined;
  onClose: () => void;
}

const ToScreen = ({ id }: { id: string }) => <Link href={addressOf("screens", id)}>{nameOf(id)}</Link>;

/** The texts of things say which one they are of. */
const labelOf = ({ path }: TextRow): string => {
  const { id, label } = placeOf(path);
  return [id, label].filter(Boolean).join(" · ");
};

const Texts = ({ title, rows }: { title: string; rows: readonly TextRow[] }) =>
  rows.length > 0 && (
    <section className="screen-panel__part">
      <h3>{title}</h3>
      {rows.map((row) => (
        <GameText key={row.path.join("\n")} row={row} label={labelOf(row)} />
      ))}
    </section>
  );

/** The field of a text, once the page shows it in its language. */
function focusText(key: string) {
  const field = document.querySelector(`[data-key="${CSS.escape(key)}"]`);
  const input = field?.matches("textarea, input") ? field : field?.querySelector("textarea, input");
  if (input instanceof HTMLElement) {
    input.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    input.focus({ preventScroll: true });
  }
}

/** What one screen says and shows, to change it next to the map. */
export function ScreenPanel({ screen, project, actions, onClose }: ScreenPanelProps) {
  const words = WORDS.screens;
  const { pickLang } = useStudio();
  const { menus, lang } = project.editing;
  const rows = rowsOn(screen, project.editing.texts);
  const unwritten = Object.entries(missingOf(project, rows));
  // The first missing text of a language, to go to once the page writes in it.
  const [wanted, setWanted] = useState<string>();
  useEffect(() => {
    if (wanted === undefined || !wanted.startsWith(JSON.stringify([lang]).slice(0, -1))) return;
    focusText(wanted);
    setWanted(undefined);
  }, [wanted, lang]);
  const writeMissing = (missingLang: string) => {
    const first = rows.find((row) => isMissing(project, missingLang, row));
    if (!first) return;
    pickLang(missingLang);
    setWanted(keyOf(missingLang, first.path));
  };
  const story = rows.filter(({ path }) => path[0] === "story");
  const texts = rows.filter(({ path }) => path[0] === "words");
  const things = rows.filter(({ path }) => path[0] === "content");
  const options = menus ? screen.options.filter((id) => Object.hasOwn(menus.icons, id)) : [];
  const byItself = screen.goes.filter(({ by }) => by === undefined);
  const from = screensTo(screen.id);
  const about = words.about[screen.id];

  return (
    <SidePanel
      title={nameOf(screen.id)}
      subtitle={
        <p className="hint screen-panel__sub">
          {[words.flows[screen.flow], about].filter(Boolean).join(" · ")}
          {from.length > 0 && (
            <>
              <br />
              {words.from}{" "}
              {from.map(({ id }, i) => (
                <Fragment key={id}>
                  {i > 0 && ", "}
                  <ToScreen id={id} />
                </Fragment>
              ))}
            </>
          )}
        </p>
      }
      closeLabel={WORDS.closePanel}
      onClose={onClose}
    >
      {unwritten.length > 0 && (
        <section className="screen-panel__part screen-panel__missing">
          <h3>{words.missingTitle}</h3>
          <ul className="screen-panel__links">
            {unwritten.map(([missingLang, count]) => (
              <li key={missingLang}>
                <span>{words.missingIn(langName(missingLang), count)}</span>
                <Button variant="outlined" onClick={() => writeMissing(missingLang)}>
                  {words.writeThem}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Texts title={words.story} rows={story} />
      <Texts title={words.texts} rows={texts} />
      <Texts title={words.thingTexts} rows={things} />
      {menus && actions && options.length > 0 && (
        <section className="screen-panel__part screen-panel__options">
          <h3>{words.options}</h3>
          {options.map((id) => {
            const to = screen.goes.find(({ by }) => by === id)?.to;
            return (
              <div key={id} className="screen-panel__option">
                <OptionRow id={id} name={optionName(id)} menus={menus} usual={actions.usual} problems={project.problems} onOption={actions.setOption} onCamp={actions.setCamp} />
                {to && (
                  <p className="hint">
                    {words.opens} <ToScreen id={to} />
                  </p>
                )}
              </div>
            );
          })}
        </section>
      )}
      {byItself.length > 0 && (
        <section className="screen-panel__part">
          <h3>{words.byItselfTitle}</h3>
          <ul className="screen-panel__links">
            {byItself.map(({ to }) => (
              <li key={to}>
                <FontAwesomeIcon icon={faBolt} /> <ToScreen id={to} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {screen.things && (
        <section className="screen-panel__part">
          <h3>{words.things}</h3>
          <p className="hint">{words.thingsHint}</p>
          <ul className="screen-panel__links">
            {screen.things.map((view) => (
              <li key={view}>
                <Link href={addressOf(view)}>{WORDS.views[view]}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {rows.length === 0 && options.length === 0 && !screen.things && <p className="hint">{words.nothing}</p>}
    </SidePanel>
  );
}
