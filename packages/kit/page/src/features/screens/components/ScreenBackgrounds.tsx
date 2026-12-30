import { useToast } from "@sito/ui";
import { useState } from "react";
import { ConfirmDialog, InfoTip, Switch } from "@/shared/components";
import { PictureWell } from "@/features/things/ThingsView/PictureWell";
import type { MenusActions } from "@/features/screens/hooks/useMenus";
import { SHARED_BACKGROUNDS } from "@/features/screens/constants";
import { WORDS } from "@/lang";
import { useStudio } from "@/shared/hooks/useStudio";
import type { Menus, Project } from "@/shared/lib";

interface ScreenBackgroundsProps {
  backgrounds: readonly string[];
  project: Project;
  menus: Menus | null;
  actions: MenusActions | undefined;
}

/**
 * The background pictures of a screen. One alone shows big; several go in a row that scrolls sideways.
 * A screen whose steps share a picture asks first whether one is enough: then only that one shows.
 */
export function ScreenBackgrounds({ backgrounds, project, menus, actions }: ScreenBackgroundsProps) {
  const words = WORDS.screens;
  const { setPicture } = useStudio();
  const toast = useToast();
  const pictures = project.editing.pictures.screens ?? {};
  const shared = backgrounds.find((id) => SHARED_BACKGROUNDS.includes(id));
  const steps = shared === undefined ? backgrounds : backgrounds.filter((id) => id !== shared);
  const stepsWithOwn = steps.filter((id) => pictures[id] !== undefined);
  const [isOne, setIsOne] = useState(stepsWithOwn.length === 0);
  const [isAsking, setIsAsking] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);

  const chooseOne = (on: boolean) => {
    if (!on) return setIsOne(false);
    if (stepsWithOwn.length === 0 || !setPicture) return setIsOne(true);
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
    setIsOne(true);
  };

  const shown = shared === undefined ? backgrounds : isOne ? [shared] : steps;
  const isStrip = shown.length > 1;

  return (
    <div className="detail__backgrounds">
      <span className="field__head">
        <span className="field-group__label">{words.backgrounds}</span>
        <InfoTip text={words.backgroundsHint} />
      </span>
      {shared !== undefined && (
        <span className="field__head">
          <Switch label={words.oneForAll} data-key="one-for-all" isOn={isOne} onChange={chooseOne} />
          <InfoTip text={words.oneForAllHint} />
        </span>
      )}
      <div className={isStrip ? "detail__portraits detail__portraits--strip" : "detail__portraits detail__portraits--one"}>
        {shown.map((id) => {
          const isShared = id === shared;
          const isBlack = !isShared && (menus?.blackScreens?.includes(id) ?? false);
          const name = words.backgroundNames[id] ?? id;
          return (
            <div key={id} className="screen-media">
              <PictureWell table="screens" pictureId={id} name={name} label={name} picture={pictures[id]} />
              {isShared && <p className="hint">{words.sharedHint}</p>}
              {actions && !isShared && (
                <div className="screen-media__row">
                  <span className="field__head">
                    <Switch label={words.blackScreen} data-key={`black-${id}`} isOn={isBlack} onChange={(on) => actions.setBlack(id, on)} />
                    <InfoTip text={words.blackHint} />
                  </span>
                  {isBlack && <p className="hint">{words.blackOn}</p>}
                </div>
              )}
            </div>
          );
        })}
      </div>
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
