import { faImage, faSpinner, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button } from "@sito/ui";
import { useEffect, useRef, useState, type Ref } from "react";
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
  onClose: () => void;
}

/**
 * Over the preview once its background is pressed: change its picture, or take it away.
 * It closes once that is done, on Escape and on a press anywhere else.
 */
export function BackgroundActions({ picture: { busy, put, remove }, fileRef, onChoose, name, note, hasOwn, onClose }: BackgroundActionsProps) {
  const words = WORDS.things.picture;
  const [isRemoving, setIsRemoving] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const toBackground = () => card.current?.closest(".layout-view")?.querySelector<HTMLElement>(".layout-behind")?.focus({ preventScroll: true });
  useEffect(() => {
    card.current?.querySelector("button")?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    const press = (event: PointerEvent) => {
      if (!card.current?.contains(event.target as Node)) onClose();
    };
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      toBackground();
      onClose();
    };
    window.addEventListener("pointerdown", press, true);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("pointerdown", press, true);
      window.removeEventListener("keydown", key);
    };
  });
  const done = () => {
    toBackground();
    onClose();
  };
  return (
    <div ref={card} className="layout-actions" role="dialog" aria-label={WORDS.screens.backgrounds} aria-busy={busy}>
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
          if (file) void put(file).then(done);
        }}
      />
      {hasOwn &&
        (isRemoving ? (
          <span className="detail__remove">
            <Button variant="outlined" color="error" type="button" disabled={busy} onClick={() => void remove().then(done)}>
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
