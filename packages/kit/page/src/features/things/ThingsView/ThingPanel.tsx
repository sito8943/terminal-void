import { faTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button } from "@sito/ui";
import { SidePanel } from "@/shared/components";
import { WORDS } from "@/lang";
import { ThingFields } from "./ThingFields";
import type { FormProps } from "./types";

interface ThingPanelProps extends FormProps {
  onClose: () => void;
  onDelete: () => void;
}

/** Everything about one scenario, skill or item, next to their cards. */
export function ThingPanel({ onClose, onDelete, ...props }: ThingPanelProps) {
  const { id, actions } = props;
  return (
    <SidePanel
      title={actions.nameOf(id)}
      subtitle={<code className="hint">{id}</code>}
      closeLabel={WORDS.closePanel}
      onClose={onClose}
      footer={
        <Button variant="outlined" color="error" onClick={onDelete}>
          <FontAwesomeIcon icon={faTrash} />
          {WORDS.things.delete[actions.table]}
        </Button>
      }
    >
      <ThingFields {...props} />
    </SidePanel>
  );
}
