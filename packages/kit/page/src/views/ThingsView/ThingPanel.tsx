import { faTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button } from "@sito/ui";
import { FieldGroup, GameText, ProblemNote, SidePanel } from "../../components";
import { WORDS } from "../../lang";
import { rowAt, thingAt } from "../../lib";
import { FORMS } from "./forms";
import type { FormProps } from "./types";
import { problemsOfThing } from "./utils";

interface ThingPanelProps extends FormProps {
  onClose: () => void;
  onDelete: () => void;
}

/** Everything about one enemy, item or class. */
export function ThingPanel({ onClose, onDelete, ...props }: ThingPanelProps) {
  const { id, project, actions } = props;
  const { texts, langs } = project.editing;
  const Form = FORMS[actions.table];
  const place = ["content", actions.table, id];
  // Only potions say what they do: the game shows the numbers of a weapon.
  const isItem = actions.table === "items";
  const parts = isItem && thingAt(project.editing.data, "items", id).type !== "weapon" ? (["name", "description"] as const) : (["name"] as const);
  return (
    <SidePanel
      title={actions.nameOf(id)}
      subtitle={<code className="hint">{id}</code>}
      closeLabel={WORDS.closePanel}
      onClose={onClose}
      footer={
        <Button variant="outlined" color="error" onClick={onDelete}>
          <FontAwesomeIcon icon={faTrash} />
          {WORDS.things.delete[actions.table]}
        </Button>
      }
    >
      {problemsOfThing(project, actions.table, id).map((problem) => (
        <ProblemNote key={problem.where + problem.message} problem={problem} />
      ))}
      {parts.map((part) => (
        <FieldGroup key={part} label={WORDS.map.fields[part]}>
          {langs.map((lang) => (
            <GameText key={lang} row={rowAt(texts, isItem ? [...place, part] : place)} lang={lang} problems={project.problems} hasLabel={langs.length > 1} />
          ))}
        </FieldGroup>
      ))}
      <Form {...props} />
    </SidePanel>
  );
}
