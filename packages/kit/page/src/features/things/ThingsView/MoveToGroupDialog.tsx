import { Dialog } from "@sito/ui";
import { useState } from "react";
import { AutocompleteField, CLOSE_ICON, FormActions, TextField } from "@/shared/components";
import { useChange } from "@/shared/hooks/useChange";
import type { ThingActions } from "@/features/things/hooks/useThings";
import { langName, WORDS } from "@/lang";
import { addThing, groupsFor, idFrom, movableToGroup, moveToGroup, takenIds, type Project } from "@/shared/lib";

interface MoveToGroupDialogProps {
  project: Project;
  actions: ThingActions;
  /** The damage types picked. */
  types: readonly string[];
  onClose: () => void;
  onMoved: () => void;
}

/** Choices that are not a group of the game. */
const NONE = " none";
const NEW = " new";

/** Puts the damage types picked into a group of the game, a new one, or out of any group; those that can't go stay as they are. */
export function MoveToGroupDialog({ project: { editing }, actions, types, onClose, onMoved }: MoveToGroupDialogProps) {
  const { data, texts, langs, lang } = editing;
  const words = WORDS.things.damageType.move;
  const change = useChange();
  const [choice, setChoice] = useState("");
  const [written, setWritten] = useState("");
  const [saving, setSaving] = useState(false);
  const name = written.trim();
  const isNew = choice === NEW;
  // A new group takes in all of them but the groups; an old one, those that are not there yet.
  const group = choice === "" || choice === NONE || isNew ? null : choice;
  const moving = isNew ? movableToGroup(data, types, NEW) : choice === "" ? [] : movableToGroup(data, types, group);
  const isReady = moving.length > 0 && (!isNew || (name !== "" && lang !== null));

  const move = async () => {
    if (saving || !isReady) return;
    setSaving(true);
    const id = isNew ? idFrom(name, takenIds(data, "damageTypes"), WORDS.things.one.damageTypes) : group;
    const created = isNew && lang !== null ? addThing(data, texts, { table: "damageTypes", id: id ?? "", names: { [lang]: name }, like: undefined }) : [];
    const label = id === null ? words.out(moving.length) : words.moved(moving.length, isNew ? name : actions.nameOf(id));
    const isMoved = await change([...created, ...moveToGroup(data, moving, id)], label, { tell: true });
    setSaving(false);
    if (isMoved) onMoved();
  };

  return (
    <Dialog
      open
      title={words.button}
      closeLabel={WORDS.close}
      closeIcon={CLOSE_ICON}
      onClose={onClose}
      onSubmit={(event) => {
        event.preventDefault();
        return move();
      }}
    >
      <div className="form">
        <p>{words.summary(types.length)}</p>
        <AutocompleteField
          label={words.group}
          data-key="group"
          value={choice}
          options={[
            { value: "", label: words.pick },
            ...groupsFor(data, types).map((value) => ({ value, label: actions.nameOf(value) })),
            { value: NONE, label: words.none },
            { value: NEW, label: words.new },
          ]}
          onChange={setChoice}
        />
        {isNew && (
          <TextField
            label={words.newName}
            hint={lang !== null && langs.length > 1 ? WORDS.langs.onlyIn(langName(lang)) : undefined}
            lang={lang ?? undefined}
            required
            value={written}
            onChange={(event) => setWritten(event.target.value)}
          />
        )}
        {choice !== "" && <p className="hint">{moving.length > 0 ? words.plan(moving.length, types.length - moving.length) : words.nothing}</p>}
      </div>
      <FormActions submitText={words.submit} cancelText={WORDS.cancel} onCancel={onClose} isLoading={saving} canSubmit={isReady} />
    </Dialog>
  );
}
