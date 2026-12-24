import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useOptionCursor, useTypewriter } from "@/shared/hooks";
import { OptionList } from "@/shared/components/OptionList";
import { KEY_GUARD_MS } from "./constants";
import type { UpdateDialogProps, UpdateStage } from "./types";
import { progressBar } from "./utils";

/**
 * A new version is ready: update now or later. Updating saves the game and types a short reboot sequence before the page
 * reloads. Same keys as the game (arrows, Enter, numbers); Escape is "later".
 */
export function UpdateDialog({ texts, hero, onSave, onInstall, onLater }: UpdateDialogProps) {
  const [stage, setStage] = useState<UpdateStage>("ask");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openedAt = useRef(0);

  // Layout effect: it has to close before it leaves the page, to give the focus back to the prompt.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    openedAt.current = performance.now();
    return () => dialog?.close();
  }, []);

  const steps = useMemo(
    () => (stage === "rebooting" ? texts.steps(hero).map((text, id) => ({ id, text })) : []),
    [stage, texts, hero],
  );
  const typewriter = useTypewriter(steps);
  const shown = steps.map((step) => typewriter.reveal(step) ?? "");
  const typed = shown.join("").length / Math.max(steps.map((s) => s.text).join("").length, 1);
  const rebooted = stage === "rebooting" && typewriter.done;
  useEffect(() => {
    if (rebooted) onInstall();
  }, [rebooted]); // once, whatever the parent passes on each render

  const later = { label: texts.later, detail: texts.laterDetail, run: onLater };
  const update = { label: texts.now, detail: texts.nowDetail(hero), run: () => setStage(onSave() ? "rebooting" : "failed") };
  const options = stage === "ask" ? [update, later] : stage === "failed" ? [later] : [];
  const cursor = useOptionCursor(options.length, stage);

  const onKeyDown = (event: KeyboardEvent) => {
    if (performance.now() - openedAt.current < KEY_GUARD_MS) return event.preventDefault();
    if (event.key === "ArrowUp" || event.key === "ArrowDown") cursor.move(event.key === "ArrowUp" ? -1 : 1);
    else if (event.key === "Enter") options[cursor.index]?.run();
    else if (/^[1-9]$/.test(event.key)) options[Number(event.key) - 1]?.run();
    else return;
    event.preventDefault();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="update-title"
      tabIndex={-1}
      onKeyDown={onKeyDown}
      onCancel={(event) => {
        event.preventDefault();
        if (stage !== "rebooting") onLater();
      }}
      className="m-auto w-[min(56ch,calc(100vw-2rem))] border border-story bg-bg px-4 py-3 font-mono text-fg shadow-[0_0_40px] shadow-story/30 outline-none backdrop:bg-bg/80 motion-safe:animate-fade-in"
    >
      <h2 id="update-title" className="mb-2 text-base font-bold text-story">
        {texts.title}
      </h2>
      <div role="status">
        {stage === "ask" && texts.story.map((line) => <p key={line} className="mb-1">{line}</p>)}
        {stage === "failed" && <p className="text-bad">{texts.failed}</p>}
        {stage === "rebooting" && shown.map((line, i) => <p key={i} className="mb-1 min-h-[1lh] text-good">{line}</p>)}
      </div>
      {stage === "rebooting" && (
        <p aria-hidden="true" className="mt-3 whitespace-pre text-story">
          {progressBar(typed)} {Math.round(typed * 100)}%
        </p>
      )}
      <OptionList options={options} selected={cursor.index} onChoose={(option) => option.run()} onHover={cursor.select} />
    </dialog>
  );
}
