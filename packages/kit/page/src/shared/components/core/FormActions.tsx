import { Button } from "@sito/ui";

interface FormActionsProps {
  submitText: string;
  cancelText: string;
  onCancel: () => void;
  isLoading?: boolean;
  /** Only the submit button: cancelling is always possible. */
  canSubmit?: boolean;
}

/** The buttons of a dialog's form. @sito/ui's DialogActions disables Cancel too when the form isn't ready. */
export function FormActions({ submitText, cancelText, onCancel, isLoading = false, canSubmit = true }: FormActionsProps) {
  return (
    <div className="sito-ui-dialog-actions sito-ui-dialog-actions--end">
      <Button type="submit" color="primary" variant="submit" disabled={!canSubmit} loading={isLoading}>
        {submitText}
      </Button>
      <Button type="button" variant="outlined" disabled={isLoading} onClick={onCancel}>
        {cancelText}
      </Button>
    </div>
  );
}
