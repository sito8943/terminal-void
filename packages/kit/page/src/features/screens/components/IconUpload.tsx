import { faSpinner, faTrash, faUpload } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { IconButton } from "@sito/ui";
import { useState } from "react";
import { usePicture } from "@/features/things/hooks/usePicture";
import { ICON_ACCEPT } from "@/features/things/lib/pictures";
import { WORDS } from "@/lang";
import { ConfirmDialog } from "@/shared/components";

interface IconUploadProps {
  /** The option the icon is of: the name of its file. */
  id: string;
  name: string;
  hasPicture: boolean;
}

/** Puts the maker's own picture as an option's icon, or takes it away; nothing where pictures can't be written. */
export function IconUpload({ id, name, hasPicture }: IconUploadProps) {
  const words = WORDS.menus.icon;
  const { canChange, busy, put, remove } = usePicture("icons", id);
  const [isRemoving, setIsRemoving] = useState(false);
  if (!canChange) return null;

  return (
    <div className="option__tools">
      <label className="option__upload" title={words.upload(name)} aria-busy={busy}>
        <FontAwesomeIcon icon={busy ? faSpinner : faUpload} spinPulse={busy} />
        <span className="detail__file">{words.upload(name)}</span>
        <input
          type="file"
          accept={ICON_ACCEPT}
          className="detail__file"
          data-key={`icon-${id}`}
          disabled={busy}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void put(file);
          }}
        />
      </label>
      {hasPicture && <IconButton aria-label={words.remove(name)} title={words.remove(name)} icon={<FontAwesomeIcon icon={faTrash} />} disabled={busy} onClick={() => setIsRemoving(true)} />}
      {isRemoving && (
        <ConfirmDialog
          title={words.ask(name)}
          confirmText={words.yes}
          cancelText={WORDS.cancel}
          closeLabel={WORDS.cancel}
          isPending={busy}
          onConfirm={() => void remove().then(() => setIsRemoving(false))}
          onCancel={() => setIsRemoving(false)}
        >
          <p>{words.gone}</p>
        </ConfirmDialog>
      )}
    </div>
  );
}
