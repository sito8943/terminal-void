import { Dialog } from "@sito/ui";
import { useState } from "react";
import { AutocompleteField, CLOSE_ICON, FormActions, Note, SelectField, TextField } from "@/shared/components";
import type { ThingActions } from "@/features/things/hooks/useThings";
import { langName, WORDS } from "@/lang";
import { roomOptions } from "@/features/things/ThingsView/utils";
import { idFrom, idsOf, ITEM_TYPES, itemsOf, takenIds, thingAt, type ItemType, type Project } from "@/shared/lib";

interface NewThingDialogProps {
  project: Project;
  actions: ThingActions;
  /** The one that was open: the new one starts like it. */
  like: string | undefined;
  onClose: () => void;
  onAdded: (id: string) => void;
}

export function NewThingDialog({ project: { editing }, actions, like: open, onClose, onAdded }: NewThingDialogProps) {
  const { data, langs, lang } = editing;
  const { table } = actions;
  const words = WORDS.things;
  const isItem = table === "items";
  const [type, setType] = useState<ItemType>((isItem && open !== undefined && thingAt(data, "items", open).type) || "weapon");
  const isScenario = table === "scenarios";
  const areas = isScenario ? idsOf(data.areas) : [];
  const [area, setArea] = useState((isScenario && open !== undefined && thingAt(data, "scenarios", open).area) || areas[0]);
  const isNpc = table === "npcs";
  const rooms = isNpc ? idsOf(data.rooms) : [];
  const [room, setRoom] = useState((isNpc && open !== undefined && thingAt(data, "npcs", open).room) || rooms[0]);
  const alike = (one: ItemType) => (isItem ? itemsOf(data, one) : isScenario ? [] : idsOf(data[table]));
  const ids = alike(type);
  const [written, setWritten] = useState("");
  // Optional: the one that was open, or none (a plain one, from scratch).
  const [like, setLike] = useState(open !== undefined && ids.includes(open) ? open : undefined);
  const [short, setShort] = useState("");
  const isAbility = table === "stats";
  const isCheck = table === "checks";
  const [saving, setSaving] = useState(false);
  const name = written.trim();
  const isReady = name !== "" && (!isAbility || short.trim() !== "") && !(isScenario && area === undefined) && !(isNpc && room === undefined);

  const add = async () => {
    if (saving || lang === null || !isReady) return;
    setSaving(true);
    const id = idFrom(name, takenIds(data, table), words.one[table]);
    const isAdded = await actions.add({ id, names: { [lang]: name }, shorts: isAbility ? { [lang]: short } : undefined, like, type, area, room });
    setSaving(false);
    if (isAdded) onAdded(id);
  };

  return (
    <Dialog
      open
      title={words.new[table]}
      closeLabel={WORDS.close}
      closeIcon={CLOSE_ICON}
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
              setLike(undefined);
            }}
          />
        )}
        <TextField
          label={isCheck ? words.check.idLabel : WORDS.map.fields.name}
          hint={isCheck ? words.check.idHint : lang !== null && langs.length > 1 ? WORDS.langs.onlyIn(langName(lang)) : undefined}
          lang={lang ?? undefined}
          required
          value={written}
          onChange={(event) => setWritten(event.target.value)}
        />
        {isAbility && <TextField label={WORDS.map.fields.short} hint={words.stat.shortHint} lang={lang ?? undefined} required value={short} onChange={(event) => setShort(event.target.value)} />}
        {isScenario && area !== undefined && <AutocompleteField label={words.scenario.area} hint={words.scenario.areaHint} data-key="area" value={area} options={areas.map((value) => ({ value, label: actions.nameOf(value, "areas") }))} onChange={setArea} />}
        {isScenario && area === undefined && <Note tone="error">{words.scenario.noArea}</Note>}
        {isNpc && room !== undefined && <AutocompleteField label={words.npc.room} hint={words.npc.roomHint} data-key="room" value={room} options={roomOptions(data, rooms, actions.nameOf)} onChange={setRoom} />}
        {isNpc && room === undefined && <Note tone="error">{words.npc.noRooms}</Note>}
        {ids.length > 0 && (
          <AutocompleteField
            label={words.like}
            hint={words.likeHint}
            data-key="like"
            value={like ?? ""}
            options={[{ value: "", label: words.likeNone }, ...ids.map((value) => ({ value, label: actions.nameOf(value) }))]}
            onChange={(value) => setLike(value || undefined)}
          />
        )}
      </div>
      <FormActions submitText={words.add[table]} cancelText={WORDS.cancel} onCancel={onClose} isLoading={saving} canSubmit={isReady} />
    </Dialog>
  );
}
