import { faCircleExclamation, faTriangleExclamation } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { ReactNode } from "react";

interface NoteProps {
  tone: "error" | "warning";
  id?: string;
  children: ReactNode;
}

/** Something that needs a look: an icon and words, never only a color. */
export function Note({ tone, id, children }: NoteProps) {
  return (
    <div id={id} className={`note note--${tone}`}>
      <FontAwesomeIcon className="note__icon" icon={tone === "error" ? faCircleExclamation : faTriangleExclamation} />
      <div className="note__text">{children}</div>
    </div>
  );
}
