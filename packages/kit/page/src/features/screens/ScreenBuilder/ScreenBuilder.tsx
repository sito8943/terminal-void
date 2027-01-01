import { faArrowLeft, faDesktop, faMobileScreen, faTabletScreenButton } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button, IconButton, Tooltip } from "@sito/ui";
import { LAYOUT_BREAKPOINTS, type LayoutBreakpoint } from "@terminal-void/look";
import { useEffect, useRef, useState } from "react";
import type { MenusActions } from "@/features/screens/hooks/useMenus";
import { missingOf, nameOf, rowsOn } from "@/features/screens/ScreensView/utils";
import type { Screen } from "@/features/screens/types";
import { colorsOf, LABELS_AT } from "@/features/screens/utils";
import { SHARED_BACKGROUNDS } from "@/features/screens/constants";
import { usePicture } from "@/features/things/hooks/usePicture";
import { WORDS } from "@/lang";
import { Tabs, UndoTools, type Tab } from "@/shared/components";
import { AutocompleteField, InfoTip, Note } from "@/shared/components/core";
import { useStudio } from "@/shared/hooks";
import { isMissing, keyOf, problemsAt, rowAt, setTabInAddress, tabInAddress, type Menus, type Project } from "@/shared/lib";
import { appPanelOf } from "./appPanel";
import { BackgroundActions } from "./BackgroundActions";
import { MAP_STEP, PAD, PLACE_FIRST } from "./constants";
import { CornersTab } from "./CornersTab";
import { DialogPreview } from "./DialogPreview";
import { focusBox, focusCard, focusText } from "./dom";
import { LeadsTab } from "./LeadsTab";
import { LookTab } from "./LookTab";
import { OptionsTab } from "./OptionsTab";
import { Preview } from "./Preview";
import { TextsTab } from "./TextsTab";
import { ThingsTab } from "./ThingsTab";
import type { BoxPart } from "./types";
import { useRequest } from "./useRequest";
import { isFight, pictureTarget, readLayout, screenPlaces } from "./utils";
import { backgroundOf, dialogOf, linesOf, optionViewOf, shopIn, stepsOf, titleOf, tradeOption } from "./views";

/** The icon of each width, smallest first. */
const WIDTH_ICONS: Readonly<Record<LayoutBreakpoint, typeof faDesktop>> = { phone: faMobileScreen, tablet: faTabletScreenButton, desktop: faDesktop };

interface ScreenBuilderProps {
  screen: Screen;
  project: Project;
  /** None when look.json can't be read. */
  menus: Menus | null;
  actions: MenusActions;
  onBack: () => void;
}

/** One screen of the game as players see it, and beside it what can be changed of it. Pressing a part of the preview shows its fields. */
export function ScreenBuilder({ screen, project, menus, actions, onBack }: ScreenBuilderProps) {
  const words = WORDS.layout;
  const screenWords = WORDS.screens;
  const tabWords = screenWords.tabs;
  const { pickLang } = useStudio();
  const { lang } = project.editing;
  const [breakpoint, setBreakpoint] = useState<LayoutBreakpoint>("desktop");
  const steps = stepsOf(screen);
  const [step, setStep] = useState(steps[0]);
  const [part, setPart] = useState(() => tabInAddress() ?? "");
  const [picked, setPicked] = useState<string>();
  const wantText = useRequest((key) => key.startsWith(JSON.stringify([lang]).slice(0, -1)) && focusText(key));
  const wantCard = useRequest(focusCard);
  const [pickedBox, setPickedBox] = useState<BoxPart>();
  const wantBox = useRequest(focusBox);
  // Where the app puts the options; the corners' fields are only for screens that have something in one.
  // As the game does: no shop option where there is no shop, and a shop NPC's is named after them.
  const shop = shopIn(project);
  const shown = shop.at === "none" ? { ...screen, options: screen.options.filter((id) => id !== "shop") } : screen;
  const places = menus && screenPlaces(shown, menus, breakpoint);
  const viewOf = (id: string, own: Menus) => {
    const option = optionViewOf(id, project, own);
    return id === "shop" && shop.at === "npc" ? tradeOption(option, project, shop.npc) : option;
  };
  const notes = {
    ...(shop.at === "none" && { shop: { text: words.noShop, isOff: true } }),
    ...(shop.at === "npc" && { shop: { text: words.shopByNpc, isOff: false } }),
  };
  const cornered = places ? Object.values(places.corners).flat() : [];
  const hasPad = places?.pad !== undefined;
  const hasCorners = cornered.length > 0 || hasPad;
  const pickBox = (box: BoxPart) => {
    setPart("corners");
    setPickedBox(box);
    wantBox(box);
  };

  // The picture the preview's background changes: the one all steps share, or the own one of the step shown.
  const [isSplit, setIsSplit] = useState(false);
  const pictures = project.editing.pictures.screens ?? {};
  const shared = screen.backgrounds.find((id) => SHARED_BACKGROUNDS.includes(id));
  const { target, isOne, stepsWithOwn } = pictureTarget({ shared, steps, step, pictures, isSplit });
  const picture = usePicture("screens", target ?? "");
  const fileRef = useRef<HTMLInputElement>(null);
  const choosePicture = () => fileRef.current?.click();
  const canUpload = picture.canChange && target !== undefined;
  // The card over the preview's background; another width or picture closes it.
  const cardKey = `${breakpoint} ${target}`;
  const [openCard, setOpenCard] = useState<string>();
  const isBlack = step !== undefined && (menus?.blackScreens?.includes(step) ?? false);

  // As in the game: never in a fight, over the map or without a picture.
  const canShade = step !== undefined && step !== MAP_STEP && !isFight(screen) && !isBlack;
  const isShaded = canShade && (menus?.shadeMenuOnly?.includes(step) ?? false);

  const rows = rowsOn(screen, project.editing.texts);
  const unwritten = Object.entries(missingOf(project, rows));
  const labels = (screen.labels ?? []).map((key) => rowAt(rows, [...LABELS_AT, key]));
  const options = menus ? screen.options.filter((id) => Object.hasOwn(menus.icons, id)) : [];
  const hasTexts = unwritten.length > 0 || rows.some(({ path }) => !LABELS_AT.every((key, i) => path[i] === key));
  const hasLook = screen.backgrounds.length > 0;

  const writeMissing = (missingLang: string) => {
    const first = rows.find((row) => isMissing(project, missingLang, row));
    if (!first) return;
    pickLang(missingLang);
    wantText(keyOf(missingLang, first.path));
  };

  const tabs: Tab[] = [
    ...(hasLook ? [{ key: "look", label: tabWords.look, content: (
      <LookTab
        screen={screen}
        project={project}
        menus={menus}
        actions={menus ? actions : undefined}
        background={{ isOne, stepsWithOwn, onSplit: setIsSplit, step, isBlack: menus && step !== undefined ? isBlack : undefined, onBlack: (on) => step !== undefined && actions.setBlack(step, on), isShadedBelow: menus && canShade ? isShaded : undefined, onShade: (on) => step !== undefined && actions.setShade(step, on), problems: problemsAt(project.problems, "shadeMenuOnly") }}
      />
    ) }] : []),
    ...(menus && (options.length > 0 || labels.length > 0)
      ? [{ key: "options", label: tabWords.options, content: <OptionsTab project={project} menus={menus} actions={actions} options={options} labels={labels} picked={picked} notes={notes} cornered={hasPad ? [...cornered, ...PAD] : cornered} onButtonLook={() => pickBox("button")} /> }]
      : []),
    ...(hasTexts ? [{ key: "texts", label: tabWords.texts, content: <TextsTab rows={rows} unwritten={unwritten} onWrite={writeMissing} /> }] : []),
    { key: "leads", label: tabWords.leads, content: <LeadsTab screen={screen} /> },
    ...(screen.things ? [{ key: "things", label: tabWords.things, content: <ThingsTab things={screen.things} /> }] : []),
    ...(menus && hasCorners ? [{ key: "corners", label: tabWords.corners, content: <CornersTab menus={menus} actions={actions} problems={project.problems} picked={pickedBox} /> }] : []),
  ];
  const current = tabs.find(({ key }) => key === part)?.key ?? tabs[0]?.key ?? "";
  // A reload stays on the tab open.
  useEffect(() => {
    if (current) setTabInAddress(current);
  }, [current]);
  const has = (key: string) => tabs.some((tab) => tab.key === key);

  const pickOption = (id: string) => {
    if (!has("options")) return;
    setPart("options");
    setPicked(id);
    wantCard(id);
  };

  const name = nameOf(screen.id);
  const about = [screenWords.flows[screen.flow], screenWords.about[screen.id], screen.id].filter(Boolean).join(" · ");
  const app = menus ? appPanelOf(project, menus, step) : undefined;
  const title = app?.title || titleOf(project, screen, step);
  const behind = menus ? backgroundOf(project, menus, screen, step) : undefined;
  const targetName = target === undefined ? "" : (screenWords.backgroundNames[target] ?? target);
  // Why the preview may not show the picture changed here.
  const note = isBlack ? words.blackShown : step === PLACE_FIRST && behind !== undefined && behind !== pictures[step] ? words.placeShown : undefined;
  return (
    <article className="builder" aria-label={name} style={colorsOf(menus?.colors)}>
      <header className="builder__head">
        <Button variant="outlined" type="button" onClick={onBack}>
          <FontAwesomeIcon icon={faArrowLeft} />
          {screenWords.back}
        </Button>
        <span className="field__head">
          <h1 className="detail__title">{name}</h1>
          <InfoTip text={screen.dialog ? `${words.dialogHint} (${about})` : about} />
        </span>
        <div className="builder__widths" role="group" aria-label={words.screen}>
          {LAYOUT_BREAKPOINTS.map((width) => (
            <Tooltip key={width} label={words.breakpoints[width]}>
              <IconButton aria-label={words.breakpoints[width]} aria-pressed={breakpoint === width} variant={breakpoint === width ? "submit" : undefined} color={breakpoint === width ? "primary" : undefined} icon={<FontAwesomeIcon icon={WIDTH_ICONS[width]} />} onClick={() => setBreakpoint(width)} />
            </Tooltip>
          ))}
          <InfoTip text={words.widths[breakpoint]} />
        </div>
        {steps.length > 1 && (
          <div className="builder__step">
            <AutocompleteField label={words.step} isLabelHidden data-key="step" value={step ?? ""} options={steps.map((id) => ({ value: id, label: screenWords.backgroundNames[id] ?? id }))} onChange={setStep} />
          </div>
        )}
        <div className="builder__tools">
          <UndoTools />
        </div>
      </header>
      <div className="builder__body">
        {screen.dialog ? (
          <DialogPreview key={breakpoint} breakpoint={breakpoint} dialog={dialogOf(project, screen)} background={behind} onText={has("texts") ? () => setPart("texts") : undefined} />
        ) : menus && places ? (
          <Preview
            // Another width starts fitted again.
            key={breakpoint}
            breakpoint={breakpoint}
            layout={readLayout(menus.layout)}
            corners={places.corners}
            pad={places.pad}
            listed={places.listed}
            optionOf={(id) => viewOf(id, menus)}
            lines={linesOf(project, screen, step, title)}
            title={title}
            background={behind}
            isMenuShade={isShaded}
            app={app}
            onRow={(text) => {
              setPart("texts");
              wantText(keyOf(lang ?? "", [...text]));
            }}
            onOption={pickOption}
            onBox={() => pickBox("corner")}
            onText={has("texts") ? () => setPart("texts") : undefined}
            onBackground={canUpload ? () => setOpenCard(cardKey) : has("look") ? () => setPart("look") : undefined}
            backgroundLabel={canUpload ? words.changeBehind(targetName) : words.editLook}
            onDropPicture={canUpload ? (file) => void picture.put(file) : undefined}
            actions={canUpload && openCard === cardKey && <BackgroundActions picture={picture} fileRef={fileRef} onChoose={choosePicture} name={targetName} note={note} hasOwn={pictures[target] !== undefined} onClose={() => setOpenCard(undefined)} />}
          />
        ) : (
          <Note tone="warning">{WORDS.menus.broken}</Note>
        )}
        <aside className="builder__side">
          <Tabs label={tabWords.of(name)} tabs={tabs} current={current} onPick={setPart} />
        </aside>
      </div>
    </article>
  );
}
