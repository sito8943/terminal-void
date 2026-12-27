import { faPlus } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button } from "@sito/ui";
import { useState } from "react";
import { FieldGroup, TextField } from "@/shared/components";
import { useChange } from "@/shared/hooks/useChange";
import { WORDS } from "@/lang";
import { addSubrace, idFrom, raceAbove, subracesIn, takenIds } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { ThingLinks } from "./UsedBy";

/** A race's subraces, to open or add one; a subrace says whose it is (one level: it has none). */
export function RaceSubraces({ id, project, actions }: FormProps) {
  const words = WORDS.things.subrace;
  const { data, texts, lang } = project.editing;
  const change = useChange();
  const [name, setName] = useState("");
  const above = raceAbove(data, id);
  if (above !== undefined) {
    return (
      <>
        <p className="hint">{words.of(actions.nameOf(above))}</p>
        <ThingLinks groups={[{ label: words.isOne(actions.nameOf(above)), table: "races", ids: [above] }]} project={project} actions={actions} />
      </>
    );
  }
  const ids = subracesIn(data, id);
  const add = () => {
    const written = name.trim();
    if (!written || lang === null) return;
    const subrace = idFrom(written, takenIds(data, "races"), WORDS.things.one.races);
    void change(addSubrace(data, texts, id, subrace, { [lang]: written }), WORDS.added(written), { tell: true });
    setName("");
  };
  return (
    <>
      <p className="hint">{words.about}</p>
      <FieldGroup label={words.list}>
        {ids.length === 0 ? <p className="hint">{words.none}</p> : <ThingLinks groups={[{ label: words.list, table: "races", ids }]} project={project} actions={actions} />}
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
            {words.add}
          </Button>
        </div>
      </FieldGroup>
    </>
  );
}
