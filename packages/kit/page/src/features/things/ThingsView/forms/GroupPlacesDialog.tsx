import { Dialog } from "@sito/ui";
import { useState } from "react";
import { CLOSE_ICON, FormActions, Switch } from "@/shared/components";
import { WORDS } from "@/lang";
import type { GroupData } from "@/shared/lib";

/** A scenario of the area, with its rooms. */
export interface GroupPlace {
  scenario: string;
  rooms: readonly string[];
}

interface GroupPlacesDialogProps {
  group: GroupData;
  places: readonly GroupPlace[];
  nameOf: (id: string, from: "scenarios" | "rooms") => string;
  onSave: (scenarios: readonly string[], rooms: readonly string[]) => void;
  onClose: () => void;
}

const toggle = (all: readonly string[], one: string, isOn: boolean) => (isOn ? [...all, one] : all.filter((other) => other !== one));

/** Where a group shows up: whole scenarios, or rooms one by one. Nothing chosen: all of its area. */
export function GroupPlacesDialog({ group, places, nameOf, onSave, onClose }: GroupPlacesDialogProps) {
  const words = WORDS.things.area;
  const [scenarios, setScenarios] = useState<readonly string[]>(group.scenarios ?? []);
  const [rooms, setRooms] = useState<readonly string[]>(group.rooms ?? []);
  const isWhole = scenarios.length === 0 && rooms.length === 0;

  return (
    <Dialog
      open
      title={words.whereTitle}
      closeLabel={WORDS.close}
      closeIcon={CLOSE_ICON}
      onClose={onClose}
      onSubmit={(event) => {
        event.preventDefault();
        // A room of a whole scenario is said by the scenario.
        const covered = new Set(places.filter(({ scenario }) => scenarios.includes(scenario)).flatMap((place) => place.rooms));
        onSave(scenarios, rooms.filter((room) => !covered.has(room)));
        onClose();
      }}
    >
      <div className="form">
        <p className="hint">{isWhole ? words.whereWhole : words.whereHint}</p>
        {places.length === 0 && <p className="hint">{words.noScenarios}</p>}
        {places.map(({ scenario, rooms: inside }) => {
          const isScenario = scenarios.includes(scenario);
          return (
            <div key={scenario} className="group-place">
              <Switch label={words.allOf(nameOf(scenario, "scenarios"))} isOn={isScenario} onChange={(isOn) => setScenarios(toggle(scenarios, scenario, isOn))} />
              {/* Its rooms already come with it. */}
              {!isScenario && inside.length > 0 && (
                <div className="group-place__rooms">
                  {inside.map((room) => (
                    <Switch key={room} label={nameOf(room, "rooms")} isOn={rooms.includes(room)} onChange={(isOn) => setRooms(toggle(rooms, room, isOn))} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <FormActions submitText={WORDS.things.save} cancelText={WORDS.cancel} onCancel={onClose} />
    </Dialog>
  );
}
