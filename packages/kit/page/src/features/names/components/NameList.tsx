import { useState } from "react";
import { RemovableList, TextField } from "@/shared/components";
import { useChange } from "@/shared/hooks";
import { WORDS } from "@/lang";
import { addName, removeName, namesOf, type Project } from "@/shared/lib";

interface NameListProps {
  project: Project;
  race: string;
  gender: string;
}

/** The names for one gender of one race: each can be taken out, and the field adds one more. */
export function NameList({ project, race, gender }: NameListProps) {
  const change = useChange();
  const words = WORDS.names;
  const { data } = project.editing;
  const [draft, setDraft] = useState("");
  const names = namesOf(data, race, gender);
  const add = async () => {
    if (draft.trim() === "") return;
    if (await change(addName(data, race, gender, draft), words.add)) setDraft("");
  };
  return (
    <>
      <RemovableList items={names.map((name) => ({ id: name, name }))} removeLabel={words.remove} onRemove={(_, index) => void change(removeName(data, race, gender, index), words.removed)} />
      <TextField
        label={words.add}
        isLabelHidden
        data-key={`${race}.${gender}`}
        placeholder={words.add}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          void add();
        }}
        onBlur={() => void add()}
      />
    </>
  );
}
