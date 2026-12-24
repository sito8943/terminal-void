import { faFloppyDisk } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button } from "@sito/ui";
import { use } from "react";
import { createPortal } from "react-dom";
import { TopBarSlot } from "@/shared/providers";
import { WORDS } from "@/lang";

interface SaveBarProps {
  count: number;
  isSaving: boolean;
  onSave: () => void;
  onDiscard: () => void;
}

/** In the top bar, always in sight: dropping or saving the changes that wait. How many, in Save's tooltip. */
export function SaveBar({ count, isSaving, onSave, onDiscard }: SaveBarProps) {
  const slot = use(TopBarSlot);
  const words = WORDS.things;
  if (!slot) return null;
  return createPortal(
    <div className="savebar" role="group" aria-label={words.save}>
      <Button variant="outlined" type="button" disabled={count === 0 || isSaving} onClick={onDiscard}>
        {words.discard}
      </Button>
      <Button variant="submit" color="primary" type="button" disabled={count === 0} loading={isSaving} loadingLabel={words.saving} title={count > 0 ? words.unsaved(count) : undefined} onClick={onSave}>
        <FontAwesomeIcon icon={faFloppyDisk} />
        {words.save}
      </Button>
    </div>,
    slot,
  );
}
