import { faChevronRight } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Fragment } from "react";

export interface PathCrumb {
  key: string;
  label: string;
}

interface PathCrumbsProps {
  crumbs: readonly PathCrumb[];
  /** Its name for those who can't see it. */
  label: string;
  /** A crumb but the last was pressed. */
  onOpen: (key: string) => void;
  /** The empty part of the bar was pressed. */
  onEdit: () => void;
}

/** Where one is, a crumb per level; the last is where one is now. The empty part asks to write the address instead. */
export function PathCrumbs({ crumbs, label, onOpen, onEdit }: PathCrumbsProps) {
  return (
    <nav className="path path--crumbs" aria-label={label} onClick={onEdit}>
      <ol className="path__crumbs">
        {crumbs.map(({ key, label: text }, index) => (
          <Fragment key={key}>
            {index > 0 && <FontAwesomeIcon className="path__sep" icon={faChevronRight} aria-hidden />}
            <li>
              {index === crumbs.length - 1 ? (
                <span className="path__crumb path__crumb--now" aria-current="page">
                  {text}
                </span>
              ) : (
                <button
                  type="button"
                  className="path__crumb"
                  onClick={(event) => {
                    // The bar's own press asks to write; this one goes.
                    event.stopPropagation();
                    onOpen(key);
                  }}
                >
                  {text}
                </button>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}
