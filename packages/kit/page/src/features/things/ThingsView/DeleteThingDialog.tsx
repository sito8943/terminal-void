import { Dialog, DialogActions } from "@sito/ui";
import { CLOSE_ICON, ConfirmDialog } from "@/shared/components";
import type { ThingActions } from "@/features/things/hooks/useThings";
import { WORDS } from "@/lang";
import type { Project } from "@/shared/lib";
import { whyNotDelete } from "./utils";

interface DeleteThingDialogProps {
  id: string;
  project: Project;
  actions: ThingActions;
  onClose: () => void;
  onConfirm: () => void;
}

/** Asks first, or says why it can't go yet. */
export function DeleteThingDialog({ id, project, actions, onClose, onConfirm }: DeleteThingDialogProps) {
  const words = WORDS.things;
  const reasons = whyNotDelete(project, actions.table, id, actions.nameOf);
  if (reasons.length === 0) {
    return (
      <ConfirmDialog title={WORDS.deleteTitle(actions.nameOf(id))} confirmText={words.delete[actions.table]} cancelText={WORDS.cancel} closeLabel={WORDS.close} onConfirm={onConfirm} onCancel={onClose}>
        {words.deleteText[actions.table]}
      </ConfirmDialog>
    );
  }
  return (
    <Dialog open title={words.cantDelete(actions.nameOf(id))} closeLabel={WORDS.close} closeIcon={CLOSE_ICON} onClose={onClose}>
      <div className="confirm">
        {reasons.map((reason) => (
          <p key={reason}>{reason}</p>
        ))}
      </div>
      <DialogActions primaryText={WORDS.understood} onPrimaryClick={onClose} alignEnd />
    </Dialog>
  );
}
