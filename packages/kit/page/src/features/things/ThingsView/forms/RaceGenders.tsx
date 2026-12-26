import { faPlus, faTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button, IconButton, Tooltip } from "@sito/ui";
import { useState } from "react";
import { FieldGroup, GameText, TextField } from "@/shared/components";
import { WORDS } from "@/lang";
import { idFrom, idsOf, nameIn, rowAt, takenIds } from "@/shared/lib";
import { useThings } from "@/features/things/hooks/useThings";
import type { FormProps } from "@/features/things/ThingsView/types";
import { whyNotDelete } from "@/features/things/ThingsView/utils";
import { DefaultSwitch } from "./DefaultSwitch";

/** The game's genders, here where they matter: this race's name for each one (Humano, Humana), and the genders themselves, the same for every race and class. */
export function RaceGenders({ id, project, actions }: FormProps) {
  const words = WORDS.things.gender;
  const { data, texts, lang } = project.editing;
  const genders = useThings(project, "genders");
  const [name, setName] = useState("");
  const ids = idsOf(data.genders);
  const raceName = actions.nameOf(id);
  const add = () => {
    const written = name.trim();
    if (!written || lang === null) return;
    void genders.add({ id: idFrom(written, takenIds(data, "genders"), WORDS.things.one.genders), names: { [lang]: written }, like: undefined });
    setName("");
  };
  return (
    <>
      <p className="hint">{words.about}</p>
      {ids.length > 0 && (
        <FieldGroup label={words.names(raceName)}>
          {ids.map((gender) => (
            <GameText key={gender} row={rowAt(texts, ["content", "byGender", gender, "races", id])} label={genders.nameOf(gender)} placeholder={raceName} />
          ))}
        </FieldGroup>
      )}
      <FieldGroup label={words.title}>
        <ul className="genders">
          {ids.map((gender) => {
            const why = whyNotDelete(project, "genders", gender, (one, from) => nameIn(texts, lang, from ?? "genders", one));
            const remove = WORDS.things.delete.genders;
            return (
              <li key={gender} className="genders__row">
                <GameText row={rowAt(texts, ["content", "genders", gender])} label={words.name} />
                <DefaultSwitch id={gender} project={project} actions={genders} isCompact />
                <Tooltip label={why[0] ?? remove}>
                  <IconButton aria-label={remove} icon={<FontAwesomeIcon icon={faTrash} />} disabled={why.length > 0} onClick={() => void genders.remove(gender)} />
                </Tooltip>
              </li>
            );
          })}
        </ul>
        <div className="genders__add">
          <TextField
            label={words.new}
            value={name}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              add();
            }}
          />
          <Button variant="outlined" color="primary" type="button" disabled={!name.trim()} onClick={add}>
            <FontAwesomeIcon icon={faPlus} />
            {WORDS.things.add.genders}
          </Button>
        </div>
      </FieldGroup>
    </>
  );
}
