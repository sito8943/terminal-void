import { faArrowLeft, faBolt } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button } from "@sito/ui";
import { OPTION_LABELS } from "@terminal-void/web/options";
import { Fragment, useEffect, useState } from "react";
import { FieldGroup, GameText, InfoTip, Link, Switch, Tabs, type Tab } from "@/shared/components";
import { OptionRow } from "@/features/screens/components/OptionRow";
import { ScreenBackgrounds } from "@/features/screens/components/ScreenBackgrounds";
import { SongBox } from "@/features/screens/components/SongBox";
import type { MenusActions } from "@/features/screens/hooks/useMenus";
import { LABELS_OF_OPTION, SHARED_BACKGROUNDS } from "@/features/screens/constants";
import type { Screen } from "@/features/screens/types";
import { LABELS_AT, screensTo } from "@/features/screens/utils";
import { langName, optionName, placeOf, WORDS } from "@/lang";
import { useStudio } from "@/shared/hooks/useStudio";
import { addressOf, isMissing, keyOf, rowAt, setTabInAddress, tabInAddress, type Project, type TextRow } from "@/shared/lib";
import { missingOf, nameOf, rowsOn } from "./utils";

interface ScreenDetailProps {
  screen: Screen;
  project: Project;
  actions: MenusActions | undefined;
  onBack: () => void;
}

/** The app's own label of a button, in a language: what players read when the game writes none. */
const appLabel = (key: string, lang: string | null): string | undefined => {
  const all: Readonly<Record<string, Readonly<Record<string, string>>>> = OPTION_LABELS;
  return all[lang ?? ""]?.[key] ?? all.en?.[key];
};

/** The labels of an option: its own id, or the ones it has instead. */
const keysOf = (id: string): readonly string[] => LABELS_OF_OPTION[id] ?? [id];

const isLabel = ({ path }: TextRow) => LABELS_AT.every((key, i) => path[i] === key);

const ToScreen = ({ id }: { id: string }) => <Link href={addressOf("screens", id)}>{nameOf(id)}</Link>;

/** The texts of things say which one they are of. */
const labelOf = ({ path }: TextRow): string => {
  const { id, label } = placeOf(path);
  return [id, label].filter(Boolean).join(" · ");
};

const Texts = ({ title, rows }: { title: string; rows: readonly TextRow[] }) =>
  rows.length > 0 && (
    <FieldGroup label={title}>
      {rows.map((row) => (
        <GameText key={row.path.join("\n")} row={row} label={labelOf(row)} />
      ))}
    </FieldGroup>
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

/** What one screen says and shows, in a page of its own: its backgrounds on top, the rest in tabs. */
export function ScreenDetail({ screen, project, actions, onBack }: ScreenDetailProps) {
  const words = WORDS.screens;
  const { pickLang } = useStudio();
  const { menus, lang } = project.editing;
  const rows = rowsOn(screen, project.editing.texts);
  const unwritten = Object.entries(missingOf(project, rows));
  // The first missing text of a language, to go to once the page writes in it.
  const [wanted, setWanted] = useState<string>();
  const [part, setPart] = useState(() => tabInAddress() ?? "");
  useEffect(() => {
    if (wanted === undefined || !wanted.startsWith(JSON.stringify([lang]).slice(0, -1))) return;
    focusText(wanted);
    setWanted(undefined);
  }, [wanted, lang]);
  const story = rows.filter(({ path }) => path[0] === "story");
  const texts = rows.filter((row) => row.path[0] === "words" && !isLabel(row));
  const labels = (screen.labels ?? []).map((key) => rowAt(rows, [...LABELS_AT, key]));
  const things = rows.filter(({ path }) => path[0] === "content");
  const options = menus ? screen.options.filter((id) => Object.hasOwn(menus.icons, id)) : [];
  const byItself = screen.goes.filter(({ by }) => by === undefined);
  const byOption = screen.goes.filter((way): way is typeof way & { by: string } => way.by !== undefined);
  const from = screensTo(screen.id);
  const about = words.about[screen.id];
  const tabWords = words.tabs;

  const writeMissing = (missingLang: string, focusAt: string) => {
    const first = rows.find((row) => isMissing(project, missingLang, row));
    if (!first) return;
    pickLang(missingLang);
    // The texts are in their tab.
    setPart(focusAt);
    setWanted(keyOf(missingLang, first.path));
  };

  // An option's label is written in its own row; the labels of no option of the screen stay in a list of their own.
  const labelsOf = (id: string) => (menus && actions ? keysOf(id).flatMap((key) => labels.filter(({ path }) => path.at(-1) === key)) : []);
  const inRows = new Set(options.flatMap(labelsOf));
  const otherLabels = labels.filter((row) => !inRows.has(row));
  const tabs: Tab[] = [];
  if (rows.length > 0 && (story.length > 0 || texts.length > 0 || things.length > 0 || unwritten.length > 0)) {
    tabs.push({
      key: "texts",
      label: tabWords.texts,
      content: (
        <>
          {unwritten.length > 0 && (
            <FieldGroup label={words.missingTitle}>
              <ul className="screen-panel__links screen-panel__missing">
                {unwritten.map(([missingLang, count]) => (
                  <li key={missingLang}>
                    <span>{words.missingIn(langName(missingLang), count)}</span>
                    <Button variant="outlined" onClick={() => writeMissing(missingLang, "texts")}>
                      {words.writeThem}
                    </Button>
                  </li>
                ))}
              </ul>
            </FieldGroup>
          )}
          <Texts title={words.story} rows={story} />
          <Texts title={words.texts} rows={texts} />
          <Texts title={words.thingTexts} rows={things} />
        </>
      ),
    });
  }
  if ((menus && actions && options.length > 0) || labels.length > 0) {
    tabs.push({
      key: "options",
      label: tabWords.options,
      content: (
        <>
          {menus && actions && options.length > 0 && (
            <FieldGroup label={words.options} info={WORDS.menus.icon.hint}>
              <div className="option-grid">
              {options.map((id) => {
                const own = labelsOf(id);
                const now = own[0]?.values[lang ?? ""];
                return (
                  <div key={id} className="screen-panel__option">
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
                      says={typeof now === "string" && now !== "" ? now : appLabel(keysOf(id)[0] ?? id, lang)}
                      text={
                        own.length > 0 &&
                        own.map((row) => {
                          const key = row.path.at(-1) ?? "";
                          return <GameText key={key} row={row} placeholder={appLabel(key, lang)} />;
                        })
                      }
                    />
                  </div>
                );
              })}
              </div>
            </FieldGroup>
          )}
          {otherLabels.length > 0 && (
            <FieldGroup label={words.labels} info={words.labelsHint}>
              {otherLabels.map((row) => {
                const key = row.path.at(-1) ?? "";
                return <GameText key={key} row={row} label={appLabel(key, "en") ?? key} placeholder={appLabel(key, lang)} />;
              })}
            </FieldGroup>
          )}
        </>
      ),
    });
  }
  if (byItself.length > 0 || byOption.length > 0) {
    tabs.push({
      key: "leads",
      label: tabWords.leads,
      content: (
        <>
          {byOption.length > 0 && (
            <FieldGroup label={words.opens}>
              <ul className="screen-panel__links">
                {byOption.map(({ by, to }) => (
                  <li key={`${by}\n${to}`}>
                    {optionName(by)} → <ToScreen id={to} />
                  </li>
                ))}
              </ul>
            </FieldGroup>
          )}
          {byItself.length > 0 && (
            <FieldGroup label={words.byItselfTitle}>
              <ul className="screen-panel__links">
                {byItself.map(({ to }) => (
                  <li key={to}>
                    <FontAwesomeIcon icon={faBolt} /> <ToScreen id={to} />
                  </li>
                ))}
              </ul>
            </FieldGroup>
          )}
        </>
      ),
    });
  }
  if (screen.things) {
    tabs.push({
      key: "things",
      label: tabWords.things,
      content: (
        <FieldGroup label={words.things} info={words.thingsHint}>
          <ul className="screen-panel__links">
            {screen.things.map((view) => (
              <li key={view}>
                <Link href={addressOf(view)}>{WORDS.views[view]}</Link>
              </li>
            ))}
          </ul>
        </FieldGroup>
      ),
    });
  }
  const current = tabs.find(({ key }) => key === part)?.key ?? tabs[0]?.key ?? "";
  // A reload stays on the tab open.
  useEffect(() => {
    if (current) setTabInAddress(current);
  }, [current]);

  const name = nameOf(screen.id);
  // A song is of the whole screen: the shared key of its steps when it has one, else every part of it.
  const shared = screen.backgrounds.filter((id) => SHARED_BACKGROUNDS.includes(id));
  const songKeys = shared.length > 0 ? shared : screen.backgrounds;
  const subtitle = [words.flows[screen.flow], about].filter(Boolean).join(" · ");
  return (
    <article className="detail detail--banner detail--screen" aria-label={name}>
      <header className="detail__head">
        {screen.backgrounds.length > 0 && <ScreenBackgrounds backgrounds={screen.backgrounds} project={project} menus={menus} actions={actions} />}
        <div className="detail__heading">
          <Button variant="outlined" type="button" onClick={onBack}>
            <FontAwesomeIcon icon={faArrowLeft} />
            {words.back}
          </Button>
          <h1 className="detail__title">{name}</h1>
          <p className="hint screen-panel__sub">{subtitle}</p>
          <code className="hint">{screen.id}</code>
          {screen.id === "newHero" && menus && actions && (
            <span className="field__head">
              <Switch label={words.nameLast} data-key="name-last" isOn={menus.nameLast === true} onChange={actions.setNameLast} />
              <InfoTip text={words.nameLastHint} />
            </span>
          )}
          {from.length > 0 && (
            <p className="hint screen-panel__sub">
              {words.from}{" "}
              {from.map(({ id }, i) => (
                <Fragment key={id}>
                  {i > 0 && ", "}
                  <ToScreen id={id} />
                </Fragment>
              ))}
            </p>
          )}
          {actions && menus && songKeys.length > 0 && (
            <div className="screen-media__panel screen-song">
              <div className="screen-media__row">
                <SongBox screenKey={songKeys[0] ?? ""} name={name} shared={songKeys[0] === "newHero"} songs={menus.songs} files={project.editing.songs} onSong={(_, id) => actions.setPageSong(songKeys, screen.backgrounds, id)} />
              </div>
            </div>
          )}
        </div>
      </header>
      <div className="detail__body">
        {tabs.length > 0 ? <Tabs label={tabWords.of(name)} tabs={tabs} current={current} onPick={setPart} /> : <p className="hint">{words.nothing}</p>}
      </div>
    </article>
  );
}
