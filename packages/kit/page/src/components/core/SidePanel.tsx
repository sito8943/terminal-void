import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { IconButton } from "@sito/ui";
import type { ReactNode } from "react";

interface SidePanelProps {
  title: string;
  /** Under the title, like an id. */
  subtitle?: ReactNode;
  closeLabel: string;
  onClose: () => void;
  /** What stays in sight at the bottom, like its buttons. */
  footer?: ReactNode;
  children: ReactNode;
}

/** The form of what is open, next to where it was opened. */
export function SidePanel({ title, subtitle, closeLabel, onClose, footer, children }: SidePanelProps) {
  return (
    <aside className="panel" aria-label={title}>
      <div className="panel__head">
        <div className="panel__heading">
          <h2 className="panel__title">{title}</h2>
          {subtitle}
        </div>
        <IconButton aria-label={closeLabel} icon={<FontAwesomeIcon icon={faXmark} />} onClick={onClose} />
      </div>
      <div className="panel__body">{children}</div>
      {footer && <div className="panel__foot">{footer}</div>}
    </aside>
  );
}
