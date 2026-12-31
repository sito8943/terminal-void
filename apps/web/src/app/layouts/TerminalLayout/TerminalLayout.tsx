import { GROUP_CORNERS } from "@terminal-void/look";
import { useMemo, useRef } from "react";
import { CommandPrompt } from "@/app/components/CommandPrompt";
import { OptionCorners, besidePlaced, firstListed, placeOptions } from "@/app/components/OptionCorners";
import { useAutoScroll, useBreakpoint, lastTypedId, useDamageTyped, useCornerRoom, useLineEffects, useMapSound, useScreenSeq, useScreenSong, useSettled, useTypingSound, useVolumeSample } from "@/app/hooks";
import { useGame } from "@/app/providers";
import { EnemyScene } from "@/features/battle";
import { Background, MapPanel } from "@/features/explore";
import { HistoryLog, type HistoryLogLine } from "@/features/history";
import { UpdateDialog, useAppUpdate } from "@/features/update";
import { ScreenPanel } from "@/shared/components";
import { useOptionCursor, useTypewriter } from "@/shared/hooks";
import { haveArrived } from "@/shared/lib/effects";
import { areaOf, scenarioOf } from "@/shared/lib/engine";
import { LOOK } from "@/shared/lib/game";
import { listsScreen } from "@/shared/lib/screens";
import { TEXT_SPEEDS } from "@/shared/lib/settings";
import { hasFinePointer, parseMarked, renderLine } from "@/shared/lib/utils";
import { useLocale, useSettings, useSound } from "@/shared/providers";
import type { Option } from "@/shared/views";
import { canInterrupt, spokenIds } from "./utils";

/**
 * History on top in its own scroll box (typed out like a slow terminal); the screen panel and the prompt stay
 * pinned at the bottom, so the current screen never leaves the view.
 * Keyboard: ↑/↓ move the highlight (and ←/→, along the row of icons), Enter picks it (or runs what was typed).
 * The panel waits for the history, then types its own text (again whenever it changes), then shows the options.
 * Any Enter, arrow or click skips all typing.
 * On touch screens the options are buttons, and the prompt only shows to ask for a name.
 * The map takes the place of the history and the panel.
 * Someone speaking of a quest (`view.speech`) says their lines in the panel, under their picture; the history leaves
 * them out meanwhile, and has them after.
 * Outside fights, some groups of options (the game's, the hero's, the ways with a direction) stand in the corners of the
 * screen instead of in the list, and the column leaves them room where they reach over it.
 * The enemies stand on top of the history, where nothing moves them while the text grows.
 * The picture of the screen or of the current place is behind everything; the text column darkens it so the text stays readable.
 */
export function TerminalLayout() {
  const { game, view, screen, history, save, choose, submit } = useGame();
  const { t } = useLocale();
  const { settings } = useSettings();
  const { playSound } = useSound();
  const update = useAppUpdate();
  const inputRef = useRef<HTMLInputElement>(null);

  // What the panel says in someone's voice (the offer and, started at once, its quest), so the history doesn't too.
  const speaking = view.speech !== undefined;
  const spoken = useMemo(() => (speaking ? spokenIds(history) : new Set<number>()), [speaking, history]);
  // Lines that are only a hidden roll render as "" and are skipped.
  const rendered = useMemo(
    () => history.map((l) => ({ id: l.id, ...renderLine(t, l, settings.dice), ...(spoken.has(l.id) && { instant: true }) })).filter((l) => l.text.length > 0),
    [history, t, settings.dice, spoken],
  );
  const typewriter = useTypewriter(rendered, TEXT_SPEEDS[settings.textSpeed]);
  const screenRef = useRef<HTMLDivElement>(null);
  const columnRef = useRef<HTMLElement>(null);
  const typedId = lastTypedId(rendered, typewriter, history.at(-1)?.id ?? -1);
  useLineEffects(history, typedId, screenRef, columnRef);

  // Enemies appear with the line that brings them in; after that they change once the whole turn is typed, except
  // their HP, which goes down with each hit as it is typed.
  const foes = useSettled(view.foes, (shown) => typewriter.done || (!shown && haveArrived(history, typedId)));
  const damage = useDamageTyped(foes, history, typedId);

  const fighting = game.phase.kind === "battle" || game.phase.kind === "encounter";
  // Some screens keep their picture clear above the menu: the shade covers only the menu at the bottom.
  const menuShadeOnly = !fighting && !view.map && listsScreen(LOOK.shadeMenuOnly, screen);
  const breakpoint = useBreakpoint();
  const placed = useMemo(() => placeOptions(view.options, fighting ? undefined : GROUP_CORNERS[breakpoint]), [view.options, fighting, breakpoint]);
  const [topRef, topRoom] = useCornerRoom("top", columnRef, placed);
  const [bottomRef, bottomRoom] = useCornerRoom("bottom", columnRef, placed);

  const cursor = useOptionCursor(view.options.length, view.cursorKey ?? `${view.title}|${view.options.map((o) => o.label).join("|")}`, firstListed(view.options.length, placed, view.startAt));
  // Options with a preview stay in view while it types, so the highlight can move on at once.
  const preview = view.options[cursor.index]?.preview;
  const lines = view.speech?.lines ?? preview?.lines ?? view.lines;

  // Panel text gets new ids whenever the screen or its text changes, so its typewriter starts over.
  const screenSeq = useScreenSeq(`${view.title}\n${lines.join("\n")}`);
  const panelLines = useMemo(
    () => (typewriter.done ? lines.map((text, i) => ({ id: screenSeq * 1000 + i, ...parseMarked(text) })) : []),
    [typewriter.done, screenSeq], // screenSeq already tracks the content of lines
  );
  const panelTyper = useTypewriter(panelLines, view.instant ? 0 : TEXT_SPEEDS[preview?.speed ?? settings.textSpeed]);
  useTypingSound(typewriter.done ? panelTyper : typewriter);
  useVolumeSample();
  const allDone = typewriter.done && panelTyper.done;
  const showOptions = panelTyper.done || preview !== undefined;
  const map = typewriter.done ? view.map : undefined;
  useMapSound(map !== undefined);
  useScreenSong(screen, fighting);
  const canChoose = typewriter.done && showOptions;
  const skipAll = () => {
    typewriter.skip();
    panelTyper.skip();
  };

  const historyRef = useAutoScroll<HTMLDivElement>([
    history,
    view.title,
    typewriter.progress,
    panelTyper.progress,
    allDone,
    topRoom,
    bottomRoom,
  ]);

  // Once asked, it stays until answered; it never opens in the middle of a fight or of a text.
  const askUpdate = useSettled(update.ready, !update.ready || (allDone && canInterrupt(game, view)));

  const visible: HistoryLogLine[] = rendered.flatMap((l) => {
    if (spoken.has(l.id)) return [];
    const text = typewriter.reveal(l);
    return text === null ? [] : [{ id: l.id, line: l, length: text.length, className: l.className }];
  });

  const chooseAndRefocus = (option: Option) => {
    playSound("select");
    choose(option);
    if (hasFinePointer()) inputRef.current?.focus(); // on touch screens this would open the on-screen keyboard
  };

  const run = (text: string) => {
    if (text.trim()) playSound("select");
    submit(text);
  };

  const onSubmit = (text: string) => {
    if (!canChoose) {
      skipAll();
      if (text.trim()) run(text); // fast players never wait
      return;
    }
    const highlighted = view.options[cursor.index];
    if (!text.trim() && !view.prompt && highlighted) chooseAndRefocus(highlighted);
    else run(text);
  };

  const onArrow = (delta: -1 | 1) => {
    if (!canChoose) return skipAll();
    playSound("move");
    cursor.move(delta);
  };

  const onSideArrow = (delta: -1 | 1) => {
    if (!canChoose) return skipAll();
    const next = besidePlaced(view.options, placed, cursor.index, delta);
    if (next === undefined) return;
    playSound("move");
    cursor.select(next);
  };

  // Clicking anywhere keeps the keyboard working (focus back to the prompt), unless text is being selected.
  // Mouse only: on touch screens it would keep popping up the on-screen keyboard.
  const refocus = () => {
    if (hasFinePointer() && !window.getSelection()?.toString()) inputRef.current?.focus();
  };

  return (
    // The effects move the inner box; the outer one hides what would stick out.
    <div className="h-dvh overflow-hidden">
      <div ref={screenRef} className="relative isolate h-full">
        <Background
          screen={screen}
          place={{ area: areaOf(game.room), scenario: scenarioOf(game.room) }}
          fighting={fighting}
        />
        <main
          ref={columnRef}
          className={`mx-auto flex h-dvh max-w-[80ch] flex-col px-4 pt-4 ${menuShadeOnly ? "" : "bg-bg/80"}`}
          // Room for the corners over the column: the bottom already has 1rem of its own.
          style={{ paddingTop: topRoom || undefined, paddingBottom: bottomRoom ? `calc(${bottomRoom}px - 1rem)` : undefined }}
          onClick={refocus}
        >
          {foes && <EnemyScene foes={foes} damage={damage} />}
          <div ref={historyRef} className={map ? "hidden" : `min-h-0 flex-1 overflow-y-auto ${menuShadeOnly ? "-mx-4 flex flex-col" : ""}`}>
            {menuShadeOnly ? (
              // The story stays readable over a clear picture: it sits on the menu, and the shade grows up behind its lines only.
              <div className="mt-auto bg-bg/80 px-4 pt-2">
                <HistoryLog lines={visible} onClick={typewriter.done ? undefined : typewriter.skip} />
              </div>
            ) : (
              <HistoryLog lines={visible} onClick={typewriter.done ? undefined : typewriter.skip} />
            )}
          </div>
          <div className={map ? "flex min-h-0 flex-1 flex-col pb-4" : `shrink-0 pb-4 ${menuShadeOnly ? "-mx-4 bg-bg/80 px-4 pt-2" : ""}`}>
            {map && <MapPanel view={view} map={map} hidden={placed.cornered} selected={cursor.index} onChoose={chooseAndRefocus} onHover={cursor.select} />}
            {typewriter.done && !map && (
              <ScreenPanel
                view={view}
                lines={panelLines}
                reveal={panelTyper.reveal}
                showOptions={showOptions}
                onSkip={panelTyper.done ? undefined : skipAll}
                hidden={placed.cornered}
                selected={cursor.index}
                onChoose={chooseAndRefocus}
                onHover={cursor.select}
              />
            )}
            <CommandPrompt askName={view.prompt === "name"} onSubmit={onSubmit} onArrow={onArrow} onSideArrow={onSideArrow} inputRef={inputRef} />
          </div>
          {askUpdate && (
            <UpdateDialog
              texts={t.ui.update}
              hero={game.character?.name ?? null}
              onSave={save}
              onInstall={update.apply}
              onLater={update.postpone}
            />
          )}
        </main>
        <OptionCorners
          options={view.options}
          placed={placed}
          visible={typewriter.done && (map !== undefined || showOptions)}
          corner={LOOK.layout?.corner}
          button={LOOK.layout?.button}
          selected={cursor.index}
          onChoose={chooseAndRefocus}
          onHover={cursor.select}
          topRef={topRef}
          bottomRef={bottomRef}
        />
      </div>
    </div>
  );
}
