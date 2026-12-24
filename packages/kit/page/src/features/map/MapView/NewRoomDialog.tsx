import { Dialog, DialogActions } from "@sito/ui";
import { useState } from "react";
import type { MapActions } from "@/features/map/hooks/useMap";
import { CLOSE_ICON, Note, TextField } from "@/shared/components";
import { langName, WORDS } from "@/lang";
import { idFrom, type GameMap, type Project } from "@/shared/lib";
import { ScenarioPicker } from "./ScenarioPicker";
import type { Draft } from "./types";

interface NewRoomDialogProps {
  draft: Draft;
  project: Project;
  map: GameMap;
  actions: MapActions;
  onClose: () => void;
  onAdded: (id: string) => void;
}

export function NewRoomDialog({ draft: { from, at }, project, map, actions, onClose, onAdded }: NewRoomDialogProps) {
  const { langs, lang } = project.editing;
  const words = WORDS.map;
  const scenarios = Object.keys(map.scenarios);
  const [written, setWritten] = useState("");
  const [scenario, setScenario] = useState((from && map.rooms[from]?.scenario) || scenarios[0] || "");
  const [saving, setSaving] = useState(false);
  const name = written.trim();

  const add = async () => {
    if (saving || lang === null || !name || !scenario) return;
    setSaving(true);
    const id = idFrom(name, Object.keys(map.rooms), "room");
    const isAdded = await actions.add({ id, scenario, names: { [lang]: name }, from, at });
    setSaving(false);
    if (isAdded) onAdded(id);
  };

  return (
    <Dialog
      open
      title={words.newTitle}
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
        {from && <p className="hint">{words.newFrom(actions.nameOf(from))}</p>}
        <TextField
          label={words.fields.name}
          hint={lang !== null && langs.length > 1 ? WORDS.langs.onlyIn(langName(lang)) : undefined}
          lang={lang ?? undefined}
          required
          value={written}
          onChange={(event) => setWritten(event.target.value)}
        />
        {scenarios.length > 0 ? <ScenarioPicker project={project} map={map} value={scenario} onPick={setScenario} /> : <Note tone="error">{words.noScenario}</Note>}
      </div>
      <DialogActions primaryText={words.create} primaryType="submit" cancelText={WORDS.cancel} onCancel={onClose} isLoading={saving} disabled={!name || !scenario} alignEnd />
    </Dialog>
  );
}
