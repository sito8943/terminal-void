import { Dialog } from "@sito/ui";
import { useMemo, useRef, useState } from "react";
import { RoomFields } from "@/features/map";
import { CLOSE_ICON, FormActions } from "@/shared/components";
import type { ThingActions } from "@/features/things/hooks/useThings";
import { useStudio } from "@/shared/hooks";
import { WORDS } from "@/lang";
import { connect, disconnect, mapOf, nameIn, setDirection, setInRoom, withEdit, type Edit, type GameMap, type Project, type Result } from "@/shared/lib";
import { StudioContext, type Studio } from "@/shared/providers/StudioContext";

interface RoomDialogProps {
  room: string;
  /** The scenario whose page it opened from: its changes are said to be in it. */
  scenario: string;
  /** The thing whose page it is on, which the change is said to be of: the scenario unless said. */
  owner?: string;
  project: Project;
  map: GameMap;
  actions: ThingActions;
  onClose: () => void;
}

/** One room, as the map's panel has it, over a scenario's page. What is changed waits in it until Save; Cancel forgets it. */
export function RoomDialog({ room, scenario, owner = scenario, project, map, actions, onClose }: RoomDialogProps) {
  const outer = useStudio();
  const [kept, setKept] = useState<readonly Edit[]>([]);
  // Also read on Save, right after a text field gives its text on leaving it.
  const latest = useRef<readonly Edit[]>([]);
  const [saving, setSaving] = useState(false);
  const keep = (edits: readonly Edit[]) => {
    latest.current = [...latest.current, ...edits];
    setKept(latest.current);
  };
  const shown = useMemo(() => kept.reduce(withEdit, project), [kept, project]);
  const shownMap = mapOf(shown.editing) ?? map;
  // The texts in it write here too.
  const studio = useMemo<Studio>(
    () => ({
      ...outer,
      project: shown,
      save: async ({ edits }): Promise<Result> => {
        keep(edits);
        return { ok: true };
      },
    }),
    [outer, shown],
  );

  const save = async () => {
    if (saving) return;
    if (latest.current.length === 0) return onClose();
    setSaving(true);
    const isSaved = await actions.run(owner, latest.current, WORDS.things.scenario.rooms);
    setSaving(false);
    if (isSaved) onClose();
  };

  return (
    <Dialog
      open
      title={nameIn(shown.editing.texts, shown.editing.lang, "rooms", room)}
      closeLabel={WORDS.close}
      closeIcon={CLOSE_ICON}
      onClose={onClose}
      onSubmit={(event) => {
        event.preventDefault();
        return save();
      }}
    >
      <StudioContext value={studio}>
        <div className="form">
          <code className="hint">{room}</code>
          <RoomFields
            id={room}
            project={shown}
            map={shownMap}
            onSet={(key, value) => keep(setInRoom(shownMap, room, key, value))}
            onConnect={(to) => keep(connect(shownMap, room, to))}
            onDisconnect={(to) => keep(disconnect(shownMap, room, to))}
            onDirection={(to, direction) => keep(setDirection(shownMap, room, to, direction))}
          />
        </div>
      </StudioContext>
      <FormActions submitText={WORDS.things.save} cancelText={WORDS.cancel} onCancel={onClose} isLoading={saving} />
    </Dialog>
  );
}
