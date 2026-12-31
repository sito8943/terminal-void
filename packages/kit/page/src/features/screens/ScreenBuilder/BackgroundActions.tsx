import { faImage, faSpinner, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button } from "@sito/ui";
import { useState, type Ref } from "react";
import type { usePicture } from "@/features/things/hooks/usePicture";
import { PICTURE_ACCEPT } from "@/features/things/lib/pictures";
import { WORDS } from "@/lang";

interface BackgroundActionsProps {
  picture: ReturnType<typeof usePicture>;
  /** The file input, so a press on the background opens it too. */
  fileRef: Ref<HTMLInputElement>;
  onChoose: () => void;
  /** Whose picture it is: a step, or all of them. */
  name: string;
  /** Why the preview may not show it. */
  note: string | undefined;
  /** Whether there is a picture to take away. */
  hasOwn: boolean;
}

/** Over the preview while the background is under the pointer or has the focus: change its picture, or take it away. */
export function BackgroundActions({ picture: { busy, put, remove }, fileRef, onChoose, name, note, hasOwn }: BackgroundActionsProps) {
  const words = WORDS.things.picture;
  const [isRemoving, setIsRemoving] = useState(false);
  return (
    <div className="layout-actions" role="group" aria-label={WORDS.screens.backgrounds} aria-busy={busy}>
      <strong>{name}</strong>
      {note && <span className="hint">{note}</span>}
      <Button variant="outlined" type="button" title={words.hint} disabled={busy} onClick={onChoose}>
        <FontAwesomeIcon icon={busy ? faSpinner : faImage} spinPulse={busy} />
        {busy ? words.saving : hasOwn ? words.change : words.add}
      </Button>
      <input
        ref={fileRef}
        type="file"
        accept={PICTURE_ACCEPT}
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void put(file);
        }}
      />
      {hasOwn &&
        (isRemoving ? (
          <span className="detail__remove">
            <Button variant="outlined" color="error" type="button" disabled={busy} onClick={() => void remove().then(() => setIsRemoving(false))}>
              {words.sure}
            </Button>
            <Button variant="text" type="button" onClick={() => setIsRemoving(false)}>
              {words.keep}
            </Button>
          </span>
        ) : (
          <Button variant="text" type="button" disabled={busy} onClick={() => setIsRemoving(true)}>
            <FontAwesomeIcon icon={faTrashCan} />
            {words.remove}
          </Button>
        ))}
    </div>
  );
}
