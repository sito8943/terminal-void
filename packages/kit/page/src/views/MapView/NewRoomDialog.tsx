import { Dialog, DialogActions } from "@sito/ui";
import { useState } from "react";
import type { MapActions } from "../../hooks";
import { langName, WORDS } from "../../lang";
import { idFrom, type GameMap, type Project } from "../../lib";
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
  const { langs, mainLang } = project.editing;
  const words = WORDS.map;
  const scenarios = Object.keys(map.scenarios);
  const [names, setNames] = useState<Readonly<Record<string, string>>>({});
  const [scenario, setScenario] = useState((from && map.rooms[from]?.scenario) || scenarios[0] || "");
  const [saving, setSaving] = useState(false);
  const main = mainLang && langs.includes(mainLang) ? mainLang : langs[0];
  const name = (main && names[main]?.trim()) || "";

  const add = async () => {
    if (saving || !name || !scenario) return;
    setSaving(true);
    const id = idFrom(name, Object.keys(map.rooms));
    const isAdded = await actions.add({ id, scenario, names, from, at });
    setSaving(false);
    if (isAdded) onAdded(id);
  };

  return (
    <Dialog
      open
      title={words.newTitle}
      closeLabel={WORDS.close}
      initialFocus="first-input"
      onClose={onClose}
      onSubmit={(event) => {
        event.preventDefault();
        return add();
      }}
    >
      <div className="form">
        {from && <p className="hint">{words.newFrom(actions.nameOf(from))}</p>}
        {langs.map((lang) => (
          <label key={lang} className="panel__part">
            <span className="panel__label">{langs.length > 1 ? words.nameIn(langName(lang)) : words.fields.name}</span>
            <input className="control" lang={lang} required={lang === main} value={names[lang] ?? ""} onChange={(event) => setNames({ ...names, [lang]: event.target.value })} />
          </label>
        ))}
        {scenarios.length > 0 ? (
          <label className="panel__part">
            <span className="panel__label">{words.fields.scenario}</span>
            <ScenarioPicker project={project} map={map} value={scenario} onPick={setScenario} />
          </label>
        ) : (
          <p className="note note--error">{words.noScenario}</p>
        )}
      </div>
      <DialogActions primaryText={words.create} primaryType="submit" cancelText={words.cancel} onCancel={onClose} isLoading={saving} disabled={!name || !scenario} alignEnd />
    </Dialog>
  );
}
