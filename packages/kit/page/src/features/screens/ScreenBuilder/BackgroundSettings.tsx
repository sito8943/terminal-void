import { useToast } from "@sito/ui";
import { useState } from "react";
import { WORDS } from "@/lang";
import { ConfirmDialog, InfoTip, ProblemNote, Switch } from "@/shared/components";
import { useStudio } from "@/shared/hooks";
import type { Problem } from "@/shared/lib";

interface BackgroundSettingsProps {
  /** Whether the steps of the screen share a picture; none when they can't. */
  isOne: boolean | undefined;
  /** The steps that have a picture of their own. */
  stepsWithOwn: readonly string[];
  /** Turns "one for all" off; on again, once no step has its own. */
  onSplit: (isSplit: boolean) => void;
  /** Whether the step shown has no picture behind it; none where that can't be changed. */
  isBlack: boolean | undefined;
  step: string | undefined;
  onBlack: (on: boolean) => void;
  /** Whether the step shown is shaded only behind its menu; none where the game shades the whole column anyway. */
  isShadedBelow: boolean | undefined;
  onShade: (on: boolean) => void;
  /** What is wrong with the list of screens shaded that way. */
  problems: readonly Problem[];
}

/** What is chosen about the background besides the picture itself, which is changed in the preview. */
export function BackgroundSettings({ isOne, stepsWithOwn, onSplit, isBlack, step, onBlack, isShadedBelow, onShade, problems }: BackgroundSettingsProps) {
  const words = WORDS.screens;
  const { setPicture } = useStudio();
  const toast = useToast();
  const [isAsking, setIsAsking] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);

  const chooseOne = (on: boolean) => {
    if (!on) return onSplit(true);
    if (stepsWithOwn.length === 0 || !setPicture) return onSplit(false);
    setIsAsking(true);
  };
  // Every step without a picture of its own shows the shared one: taking theirs away is what "one for all" means.
  const removeSteps = async () => {
    if (!setPicture) return;
    setIsRemoving(true);
    const results = [];
    for (const id of stepsWithOwn) results.push(await setPicture("screens", id, null));
    setIsRemoving(false);
    setIsAsking(false);
    const failed = results.find((result) => !result.ok);
    if (failed && !failed.ok) return toast({ color: "error", message: WORDS.things.picture.failed(failed.error) });
    onSplit(false);
  };

  return (
    <div className="builder__behind">
      <span className="field__head">
        <span className="field-group__label">{words.backgrounds}</span>
        <InfoTip text={words.backgroundsHint} />
      </span>
      {isOne !== undefined && (
        <span className="field__head">
          <Switch label={words.oneForAll} data-key="one-for-all" isOn={isOne} onChange={chooseOne} />
          <InfoTip text={words.oneForAllHint} />
        </span>
      )}
      {isBlack !== undefined && (
        <span className="field__head">
          <Switch label={words.blackScreen} data-key={`black-${step}`} isOn={isBlack} onChange={onBlack} />
          <InfoTip text={words.blackHint} />
        </span>
      )}
      {isShadedBelow !== undefined && (
        <span className="field__head">
          <Switch label={words.shadeMenuOnly} data-key={`shade-${step}`} isOn={isShadedBelow} onChange={onShade} />
          <InfoTip text={words.shadeHint} />
        </span>
      )}
      {problems.map((problem) => (
        <ProblemNote key={problem.where + problem.message} problem={problem} place />
      ))}
      {isAsking && (
        <ConfirmDialog
          title={words.oneForAllAsk}
          confirmText={words.oneForAllYes}
          cancelText={WORDS.cancel}
          closeLabel={WORDS.cancel}
          isPending={isRemoving}
          onConfirm={() => void removeSteps()}
          onCancel={() => setIsAsking(false)}
        >
          <p>{words.oneForAllBody(stepsWithOwn.map((id) => words.backgroundNames[id] ?? id))}</p>
        </ConfirmDialog>
      )}
    </div>
  );
}
