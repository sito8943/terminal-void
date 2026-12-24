import { Dialog, DialogActions } from "@sito/ui";
import type { ReactNode } from "react";
import { CLOSE_ICON } from "./CloseIcon";

interface ConfirmDialogProps {
  title: string;
  /** What happens if they say yes. */
  children: ReactNode;
  confirmText: string;
  cancelText: string;
  closeLabel: string;
  tone?: "error" | "primary";
  isPending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Asks before something that is hard to take back. */
export function ConfirmDialog({ title, children, confirmText, cancelText, closeLabel, tone = "error", isPending = false, onConfirm, onCancel }: ConfirmDialogProps) {
  return (
    <Dialog open title={title} closeLabel={closeLabel} closeIcon={CLOSE_ICON} onClose={onCancel}>
      <div className="confirm">{children}</div>
      <DialogActions primaryText={confirmText} primaryProps={{ color: tone }} onPrimaryClick={onConfirm} cancelText={cancelText} onCancel={onCancel} isLoading={isPending} alignEnd />
    </Dialog>
  );
}
