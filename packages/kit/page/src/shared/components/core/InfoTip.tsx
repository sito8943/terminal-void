import { faCircleInfo } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Tooltip } from "@sito/ui";

/** An info icon that says the text on hover or focus: for what would be a long hint. */
export function InfoTip({ text }: { text: string }) {
  return (
    <Tooltip label={text} side="top">
      <button type="button" className="field__info" aria-label={text}>
        <FontAwesomeIcon icon={faCircleInfo} />
      </button>
    </Tooltip>
  );
}
