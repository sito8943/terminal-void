import { faMusic, faPause, faPlay, faSpinner, faTrash, faUpload } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { IconButton } from "@sito/ui";
import { useState, type CSSProperties, type DragEvent } from "react";
import { useSongUpload } from "@/features/screens/hooks/useSongUpload";
import { useSongPreview } from "@/features/screens/hooks/useSongPreview";
import { SONG_ACCEPT } from "@/features/screens/constants";
import { clockOf } from "@/features/screens/utils";
import { WORDS } from "@/lang";
import { AutocompleteField, InfoTip } from "@/shared/components";

interface SongBoxProps {
  /** The screen, or the group of screens, the song is of: its key in `songs` of look.json. */
  screenKey: string;
  name: string;
  shared: boolean;
  songs: Readonly<Record<string, string>> | null;
  /** By id, the address of each song of the game. */
  files: Readonly<Record<string, string>>;
  onSong: (key: string, id: string | null) => void;
}

/** The song of one screen: a small player for the chosen one, a file to drop or pick, and the game's other songs. */
export function SongBox({ screenKey, name, shared, songs, files, onSong }: SongBoxProps) {
  const words = WORDS.screens.song;
  const { canChange, busy, put } = useSongUpload((id) => onSong(screenKey, id));
  const [isOver, setIsOver] = useState(false);
  const chosen = songs?.[screenKey] ?? "";
  const src = chosen ? files[chosen] : undefined;
  const preview = useSongPreview(src);
  const ids = Object.keys(files);
  const options = [
    { value: "", label: words.none },
    ...ids.map((id) => ({ value: id, label: id })),
    ...(chosen && src === undefined ? [{ value: chosen, label: words.missing(chosen) }] : []),
  ];

  const drop = (event: DragEvent) => {
    event.preventDefault();
    setIsOver(false);
    const file = event.dataTransfer.files[0];
    if (file && canChange) void put(file);
  };
  const fileInput = (
    <input
      type="file"
      accept={SONG_ACCEPT}
      className="detail__file"
      disabled={busy}
      onChange={(event) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (file) void put(file);
      }}
    />
  );
  const share = preview.duration > 0 ? (preview.time / preview.duration) * 100 : 0;

  return (
    <section className="song" aria-label={words.label}>
      <span className="field__head">
        <span className="field-group__label">{words.label}</span>
        <InfoTip text={shared ? words.sharedHint : words.hint} />
      </span>

      {chosen ? (
        <div
          className={`song__player${isOver ? " song__player--over" : ""}`}
          onDragOver={(event) => {
            if (!canChange) return;
            event.preventDefault();
            setIsOver(true);
          }}
          onDragLeave={() => setIsOver(false)}
          onDrop={drop}
        >
          <button type="button" className="song__play" disabled={src === undefined} aria-label={preview.isPlaying ? words.pause(name) : words.play(name)} onClick={preview.toggle}>
            <FontAwesomeIcon icon={preview.isPlaying ? faPause : faPlay} />
          </button>
          <div className="song__info">
            <span className="song__name" title={chosen}>
              {src === undefined ? words.missing(chosen) : chosen}
            </span>
            <input
              type="range"
              className="song__bar"
              min={0}
              max={preview.duration || 1}
              step={0.1}
              value={preview.time}
              disabled={src === undefined}
              aria-label={words.seek}
              style={{ "--song-share": `${share}%` } as CSSProperties}
              onChange={(event) => preview.seek(Number(event.target.value))}
            />
            <span className="song__clock">
              {clockOf(preview.time)} / {preview.duration > 0 ? clockOf(preview.duration) : "–:––"}
            </span>
          </div>
          <div className="song__tools">
            {canChange && (
              <label className="song__icon" title={words.upload} aria-busy={busy}>
                <FontAwesomeIcon icon={busy ? faSpinner : faUpload} spinPulse={busy} />
                <span className="detail__file">{busy ? words.saving : words.upload}</span>
                {fileInput}
              </label>
            )}
            <IconButton aria-label={words.remove} title={`${words.remove}. ${words.removeHint}`} icon={<FontAwesomeIcon icon={faTrash} />} onClick={() => onSong(screenKey, null)} />
          </div>
        </div>
      ) : canChange ? (
        <label
          className={`song__drop${isOver ? " song__drop--over" : ""}`}
          aria-busy={busy}
          onDragOver={(event) => {
            event.preventDefault();
            setIsOver(true);
          }}
          onDragLeave={() => setIsOver(false)}
          onDrop={drop}
        >
          <FontAwesomeIcon icon={busy ? faSpinner : faMusic} spinPulse={busy} />
          <span>{busy ? words.saving : words.drop}</span>
          {fileInput}
        </label>
      ) : (
        <p className="hint">{words.silent}</p>
      )}

      {ids.length > 0 && (
        <AutocompleteField label={words.pick} data-key={`song-${screenKey}`} value={chosen} options={options} onChange={(id) => onSong(screenKey, id || null)} />
      )}
    </section>
  );
}
