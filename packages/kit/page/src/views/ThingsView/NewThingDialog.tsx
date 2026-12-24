import { Dialog, DialogActions } from "@sito/ui";
import { useState } from "react";
import { SelectField, TextField } from "../../components";
import type { ThingActions } from "../../hooks";
import { langName, WORDS } from "../../lang";
import { idFrom, idsOf, ITEM_TYPES, itemsOf, takenIds, thingAt, type ItemType, type Project } from "../../lib";

interface NewThingDialogProps {
  project: Project;
  actions: ThingActions;
  /** The one that was open: the new one starts like it. */
  like: string | undefined;
  onClose: () => void;
  onAdded: (id: string) => void;
}

export function NewThingDialog({ project: { editing }, actions, like: open, onClose, onAdded }: NewThingDialogProps) {
  const { data, langs, mainLang } = editing;
  const { table } = actions;
  const words = WORDS.things;
  const isItem = table === "items";
  const [type, setType] = useState<ItemType>((isItem && open !== undefined && thingAt(data, "items", open).type) || "weapon");
  const alike = (one: ItemType) => (isItem ? itemsOf(data, one) : idsOf(data[table]));
  const ids = alike(type);
  const [names, setNames] = useState<Readonly<Record<string, string>>>({});
  const [like, setLike] = useState(open !== undefined && ids.includes(open) ? open : ids[0]);
  const [saving, setSaving] = useState(false);
  const main = mainLang && langs.includes(mainLang) ? mainLang : langs[0];
  const name = (main && names[main]?.trim()) || "";

  const add = async () => {
    if (saving || !name) return;
    setSaving(true);
    const id = idFrom(name, takenIds(data, table), words.one[table]);
    const isAdded = await actions.add({ id, names, like, type });
    setSaving(false);
    if (isAdded) onAdded(id);
  };

  return (
    <Dialog
      open
      title={words.new[table]}
      closeLabel={WORDS.close}
      initialFocus="first-input"
      onClose={onClose}
      onSubmit={(event) => {
        event.preventDefault();
        return add();
      }}
    >
      <div className="form">
        {isItem && (
          <SelectField
            label={words.type}
            data-key="type"
            value={type}
            options={ITEM_TYPES.map((value) => ({ value, label: words.typeNames[value] }))}
            onChange={(value) => {
              setType(value as ItemType);
              setLike(alike(value as ItemType)[0]);
            }}
          />
        )}
        {langs.map((lang) => (
          <TextField
            key={lang}
            label={langs.length > 1 ? WORDS.nameIn(langName(lang)) : WORDS.map.fields.name}
            lang={lang}
            required={lang === main}
            value={names[lang] ?? ""}
            onChange={(event) => setNames({ ...names, [lang]: event.target.value })}
          />
        ))}
        {like !== undefined && <SelectField label={words.like} hint={words.likeHint} data-key="like" value={like} options={ids.map((value) => ({ value, label: actions.nameOf(value) }))} onChange={setLike} />}
      </div>
      <DialogActions primaryText={words.add[table]} primaryType="submit" cancelText={WORDS.cancel} onCancel={onClose} isLoading={saving} disabled={!name} alignEnd />
    </Dialog>
  );
}
