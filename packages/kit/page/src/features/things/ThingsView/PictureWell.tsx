import { faImage, faSpinner } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button } from "@sito/ui";
import { useState, type DragEvent } from "react";
import { usePicture } from "@/features/things/hooks/usePicture";
import { PICTURE_ACCEPT } from "@/features/things/lib/pictures";
import { WORDS } from "@/lang";
import type { PictureKind } from "@/shared/lib";

interface PictureWellProps {
  /** Which pictures it is one of: a table of things, or the screens. */
  table: PictureKind;
  /** The id of its file: the thing's, or for a class's portrait the thing's and the gender's. */
  pictureId: string;
  name: string;
  /** Whose it is, when the thing has several. */
  label?: string;
  /** The address of its picture. */
  picture: string | undefined;
}

/** The picture of one thing, big; where the studio can write pictures, a click or a dropped image changes it. */
export function PictureWell({ table, pictureId, name, label, picture }: PictureWellProps) {
  const { canChange, busy, put, remove } = usePicture(table, pictureId);
  const [isOver, setIsOver] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const words = WORDS.things.picture;
  const inside = picture ? <img src={picture} alt="" /> : name.charAt(0).toUpperCase();
  const caption = label && <span className="detail__caption">{label}</span>;
  if (!canChange)
    return (
      <div className="detail__media">
        <span className="detail__picture" aria-hidden="true">
          {inside}
        </span>
        {caption}
      </div>
    );

  const drop = (event: DragEvent) => {
    event.preventDefault();
    setIsOver(false);
    const file = event.dataTransfer.files[0];
    if (file) void put(file);
  };
  return (
    <div className="detail__media">
      <label
        className={`detail__picture detail__picture--editable${isOver ? " detail__picture--over" : ""}`}
        title={words.hint}
        aria-busy={busy}
        onDragOver={(event) => {
          event.preventDefault();
          setIsOver(true);
        }}
        onDragLeave={() => setIsOver(false)}
        onDrop={drop}
      >
        {inside}
        <span className="detail__change">
          <FontAwesomeIcon icon={busy ? faSpinner : faImage} spinPulse={busy} />
          <span className="detail__file">{busy ? words.saving : picture ? words.change : words.add}</span>
        </span>
        <input
          type="file"
          accept={PICTURE_ACCEPT}
          className="detail__file"
          disabled={busy}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void put(file);
          }}
        />
      </label>
      {caption}
      {picture &&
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
            {words.remove}
          </Button>
        ))}
    </div>
  );
}
