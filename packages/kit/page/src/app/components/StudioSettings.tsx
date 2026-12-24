import { faArrowRightFromBracket } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button } from "@sito/ui";
import { Switch } from "@/shared/components/core";
import { useStudio } from "@/shared/hooks";
import { WORDS } from "@/lang";
import { mayLeave } from "@/shared/lib";

/** How the studio saves, and going back to pick another game where there is a place for that. */
export function StudioSettings() {
  const { autoSave, setAutoSave, leave } = useStudio();
  return (
    <div className="sidebar__settings">
      <Switch label={WORDS.autoSave.label} title={WORDS.autoSave.hint} isOn={autoSave} onChange={setAutoSave} />
      {leave && (
        <Button variant="outlined" type="button" onClick={() => mayLeave() && leave()}>
          <FontAwesomeIcon icon={faArrowRightFromBracket} />
          {WORDS.changeGame}
        </Button>
      )}
    </div>
  );
}
