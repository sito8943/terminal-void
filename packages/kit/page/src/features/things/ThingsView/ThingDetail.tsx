import { faArrowLeft, faTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button } from "@sito/ui";
import { Count, Link } from "@/shared/components";
import { WORDS } from "@/lang";
import { addressOf } from "@/shared/lib";
import { ThingFields } from "./ThingFields";
import type { FormProps, ThingShape } from "./types";

interface ThingDetailProps extends FormProps {
  shape: ThingShape;
  facts: readonly string[];
  badges: readonly string[];
  /** The address of its picture. */
  picture: string | undefined;
  problems: number;
  onDelete: () => void;
}

/** One enemy, area or class in a page of its own: its picture big, what to know of it, and its form. */
export function ThingDetail({ shape, facts, badges, picture, problems, onDelete, ...props }: ThingDetailProps) {
  const { id, actions } = props;
  const name = actions.nameOf(id);
  return (
    <article className={`detail detail--${shape}`} aria-label={name}>
      <Link className="detail__back" href={addressOf(actions.table)}>
        <FontAwesomeIcon icon={faArrowLeft} />
        {WORDS.things.back[actions.table]}
      </Link>
      <header className="detail__head">
        <span className="detail__picture" aria-hidden="true">
          {picture ? <img src={picture} alt="" /> : name.charAt(0).toUpperCase()}
        </span>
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
