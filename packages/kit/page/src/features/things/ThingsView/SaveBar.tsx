import { faFloppyDisk } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button } from "@sito/ui";
import { WORDS } from "@/lang";

interface SaveBarProps {
  count: number;
  isSaving: boolean;
  onSave: () => void;
  onDiscard: () => void;
}

/** In sight at the bottom of the page: how many changes wait, and saving or dropping them. */
export function SaveBar({ count, isSaving, onSave, onDiscard }: SaveBarProps) {
  const words = WORDS.things;
  return (
    <div className="savebar" role="region" aria-label={words.save}>
      <p className="savebar__status" role="status">
        {count > 0 ? words.unsaved(count) : words.allSaved}
      </p>
      <Button variant="outlined" type="button" disabled={count === 0 || isSaving} onClick={onDiscard}>
        {words.discard}
      </Button>
      <Button variant="submit" color="primary" type="button" disabled={count === 0} loading={isSaving} loadingLabel={words.saving} onClick={onSave}>
        <FontAwesomeIcon icon={faFloppyDisk} />
        {words.save}
      </Button>
    </div>
  );
}
