import { AutocompleteField, FieldGroup, NumberField, SelectField, TextField, useDraft } from "@/shared/components";
import { WORDS } from "@/lang";
import { idsOf, kindOfObjective, labelsIn, moved, newObjective, OBJECTIVE_KINDS, objectivesOf, setLabel, setObjectives, TARGET_TABLES, targetOf, type ObjectiveData, type ObjectiveKind } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { optionsOf, roomOptions } from "@/features/things/ThingsView/utils";
import { OrderedRows } from "./OrderedRows";

/** What there is to do, one row each: what kind of thing, with whom or where, and the label over the app's. */
export function QuestObjectives(props: FormProps) {
  const { id, project, actions } = props;
  const { data, texts, langs } = project.editing;
  const words = WORDS.things.quest;
  const objectives = objectivesOf(data, id);
  const places = objectives.map((_, at) => at);
  const change = (next: readonly ObjectiveData[], from: readonly (number | undefined)[]) => void actions.run(id, setObjectives(data, texts, langs, id, next, from), words.objectives);
  const edit = (index: number, next: ObjectiveData) => change(objectives.map((one, at) => (at === index ? next : one)), places);
  const kinds = OBJECTIVE_KINDS.filter((kind) => newObjective(data, kind) !== undefined);
  const targets = (kind: ObjectiveKind, own: string) => {
    const table = TARGET_TABLES[kind];
    const ids = idsOf(data[table]);
    // A target that is not there any more stays in the list, so the select doesn't lie.
    if (kind === "go") return roomOptions(data, ids.includes(own) || own === "" ? ids : [own, ...ids], actions.nameOf);
    return optionsOf(ids, own, (one) => actions.nameOf(one, table));
  };
  const rows = objectives.map((objective, index) => {
    const kind = kindOfObjective(objective) ?? "go";
    const target = targetOf(objective);
    const name = words.objective(index + 1);
    return {
      key: `${index} ${JSON.stringify(objective)}`,
      name,
      content: (
        <>
          <div className="numbers">
            <SelectField
              label={words.kind}
              data-key={`objective.${index}.kind`}
              value={kind}
              options={[...new Set([...kinds, kind])].map((value) => ({ value, label: words.kinds[value] }))}
              onChange={(next) => {
                const fresh = newObjective(data, next as ObjectiveKind);
                if (fresh) edit(index, fresh);
              }}
            />
            <AutocompleteField label={words.targets[kind]} data-key={`objective.${index}.target`} value={target} options={targets(kind, target)} onChange={(next) => edit(index, { ...objective, [kind]: next })} />
            {kind === "defeat" && (
              <NumberField label={words.count} data-key={`objective.${index}.count`} value={objective.count ?? 1} min={1} max={99} isRequired invalidText={WORDS.number(1, 99)} onCommit={(next) => next !== null && edit(index, next === 1 ? { defeat: target } : { defeat: target, count: next })} />
            )}
          </div>
          <ObjectiveLabel {...props} index={index} />
        </>
      ),
    };
  });
  const add = kinds[0];
  return (
    <FieldGroup label={words.objectives} info={words.objectivesInfo}>
      {objectives.length === 0 && <p className="hint">{words.noObjectives}</p>}
      <OrderedRows
        rows={rows}
        removeLabel={words.remove}
        onMove={(index, to) => change(moved(objectives, index, to), moved(places, index, to))}
        onRemove={(index) => change(objectives.filter((_, at) => at !== index), places.filter((at) => at !== index))}
      />
      {add !== undefined && (
        <SelectField
          label={words.add}
          isLabelHidden
          data-key="objective.add"
          value=""
          options={[{ value: "", label: words.add }, ...kinds.map((value) => ({ value, label: words.kinds[value] }))]}
          onChange={(kind) => {
            const fresh = kind ? newObjective(data, kind as ObjectiveKind) : undefined;
            if (fresh) change([...objectives, fresh], [...places, undefined]);
          }}
        />
      )}
    </FieldGroup>
  );
}

/** What the journal says for one objective, instead of the app's words. */
function ObjectiveLabel({ id, project, actions, index }: FormProps & { index: number }) {
  const { data, texts, lang } = project.editing;
  const words = WORDS.things.quest;
  const { input } = useDraft({
    text: lang === null ? "" : (labelsIn(texts, lang, id)[index] ?? ""),
    read: (text) => text,
    onCommit: (text) => (lang === null ? false : actions.run(id, setLabel(data, texts, lang, id, index, text), words.label)),
  });
  if (lang === null) return null;
  return <TextField label={words.label} info={words.labelInfo} data-key={`objective.${index}.label`} lang={lang} placeholder={words.labelPlaceholder} {...input} />;
}
