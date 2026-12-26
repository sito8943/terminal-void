import { faBolt } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Fragment } from "react";
import { GameText, Link, SidePanel } from "@/shared/components";
import { OptionRow } from "@/features/screens/components/OptionRow";
import type { MenusActions } from "@/features/screens/hooks/useMenus";
import type { Screen } from "@/features/screens/types";
import { screensTo } from "@/features/screens/utils";
import { optionName, placeOf, WORDS } from "@/lang";
import { addressOf, type Project, type TextRow } from "@/shared/lib";
import { nameOf, rowsOn } from "./utils";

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

/** What one screen says and shows, to change it next to the map. */
export function ScreenPanel({ screen, project, actions, onClose }: ScreenPanelProps) {
  const words = WORDS.screens;
  const { menus } = project.editing;
  const rows = rowsOn(screen, project.editing.texts);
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
