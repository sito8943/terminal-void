import { useMemo, useRef } from "react";
import { CommandPrompt } from "@/app/components/CommandPrompt";
import { useAutoScroll, lastTypedId, useDamageTyped, useLineEffects, useMapSound, useScreenSeq, useScreenSong, useSettled, useTypingSound, useVolumeSample } from "@/app/hooks";
import { useGame } from "@/app/providers";
import { EnemyScene } from "@/features/battle";
import { Background, MapPanel } from "@/features/explore";
import { HistoryLog, type HistoryLogLine } from "@/features/history";
import { UpdateDialog, useAppUpdate } from "@/features/update";
import { ScreenPanel } from "@/shared/components";
import { useOptionCursor, useTypewriter } from "@/shared/hooks";
import { haveArrived } from "@/shared/lib/effects";
import { areaOf, scenarioOf } from "@/shared/lib/engine";
import { besideInRow } from "@/shared/lib/icons";
import { TEXT_SPEEDS } from "@/shared/lib/settings";
import { hasFinePointer, parseMarked, renderLine } from "@/shared/lib/utils";
import { useLocale, useSettings, useSound } from "@/shared/providers";
import type { Option } from "@/shared/views";
import { canInterrupt } from "./utils";

/**
 * History on top in its own scroll box (typed out like a slow terminal); the screen panel and the prompt stay
 * pinned at the bottom, so the current screen never leaves the view.
 * Keyboard: ↑/↓ move the highlight (and ←/→, along the row of icons), Enter picks it (or runs what was typed).
 * The panel waits for the history, then types its own text (again whenever it changes), then shows the options.
 * Any Enter, arrow or click skips all typing.
 * On touch screens the options are buttons, and the prompt only shows to ask for a name.
 * The map takes the place of the history and the panel.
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

  // Lines that are only a hidden roll render as "" and are skipped.
  const rendered = useMemo(
    () => history.map((l) => ({ id: l.id, ...renderLine(t, l, settings.dice) })).filter((l) => l.text.length > 0),
    [history, t, settings.dice],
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

  const cursor = useOptionCursor(view.options.length, view.cursorKey ?? `${view.title}|${view.options.map((o) => o.label).join("|")}`, view.startAt);
  // Options with a preview stay in view while it types, so the highlight can move on at once.
  const preview = view.options[cursor.index]?.preview;
  const lines = preview?.lines ?? view.lines;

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
  const fighting = game.phase.kind === "battle" || game.phase.kind === "encounter";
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
  ]);

  // Once asked, it stays until answered; it never opens in the middle of a fight or of a text.
  const askUpdate = useSettled(update.ready, !update.ready || (allDone && canInterrupt(game, view)));

  const visible: HistoryLogLine[] = rendered.flatMap((l) => {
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
    const next = besideInRow(view.options, cursor.index, delta);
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
        <main ref={columnRef} className="mx-auto flex h-dvh max-w-[80ch] flex-col bg-bg/80 px-4 pt-4" onClick={refocus}>
          {foes && <EnemyScene foes={foes} damage={damage} />}
          <div ref={historyRef} className={map ? "hidden" : "min-h-0 flex-1 overflow-y-auto"}>
            <HistoryLog lines={visible} onClick={typewriter.done ? undefined : typewriter.skip} />
          </div>
          <div className={map ? "flex min-h-0 flex-1 flex-col pb-4" : "shrink-0 pb-4"}>
            {map && <MapPanel view={view} map={map} selected={cursor.index} onChoose={chooseAndRefocus} onHover={cursor.select} />}
            {typewriter.done && !map && (
              <ScreenPanel
                view={view}
                lines={panelLines}
                reveal={panelTyper.reveal}
                showOptions={showOptions}
                onSkip={panelTyper.done ? undefined : skipAll}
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
      </div>
    </div>
  );
}
