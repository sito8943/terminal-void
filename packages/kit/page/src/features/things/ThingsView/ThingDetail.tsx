import { faTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button } from "@sito/ui";
import { Count } from "@/shared/components";
import { WORDS } from "@/lang";
import { PictureWell } from "./PictureWell";
import { ThingFields } from "./ThingFields";
import type { FormProps, Portrait, ThingShape } from "./types";

interface ThingDetailProps extends FormProps {
  shape: ThingShape;
  facts: readonly string[];
  badges: readonly string[];
  portraits: readonly Portrait[];
  problems: number;
  onDelete: () => void;
}

/** One enemy, area or class in a page of its own: its picture big, what to know of it, and its form. */
export function ThingDetail({ shape, facts, badges, portraits, problems, onDelete, ...props }: ThingDetailProps) {
  const { id, actions } = props;
  const name = actions.nameOf(id);
  return (
    <article className={`detail detail--${shape}`} aria-label={name}>
      <header className="detail__head">
        <div className={portraits.length > 1 ? "detail__portraits" : "detail__portraits detail__portraits--one"}>
          {portraits.map(({ pictureId, label, picture }) => (
            <PictureWell key={pictureId} table={actions.table} pictureId={pictureId} name={name} label={label} picture={picture} />
          ))}
        </div>
        <div className="detail__heading">
          <h1 className="detail__title">
            {name}
            <Count of={problems} />
          </h1>
          <code className="hint">{id}</code>
          {badges.length > 0 && (
            <span className="detail__badges">
              {badges.map((badge) => (
                <span key={badge} className="thing__badge">
                  {badge}
                </span>
              ))}
            </span>
          )}
          {facts.map((fact) => (
            <span key={fact} className="thing__fact">
              {fact}
            </span>
          ))}
        </div>
      </header>
      <div className="detail__body">
        <ThingFields {...props} />
        <div className="detail__foot">
          <Button variant="outlined" color="error" onClick={onDelete}>
            <FontAwesomeIcon icon={faTrash} />
            {WORDS.things.delete[actions.table]}
          </Button>
        </div>
      </div>
    </article>
  );
}
