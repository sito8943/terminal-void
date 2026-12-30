import { faPlus } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button } from "@sito/ui";
import { EFFECTS, type EffectMoment, type EffectRule, type EffectTarget, type SkillEffectKind } from "@terminal-void/engine";
import { useState } from "react";
import { FieldGroup } from "@/shared/components";
import { WORDS } from "@/lang";
import { conditionsIn, dataEdit, firstBlock, idsOf, savesIn, tableOf, thingAt, type BlockChoices, type BlockData } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { describeBlock } from "@/features/things/ThingsView/utils";
import { AddEffect } from "./AddEffect";
import { EffectFields } from "./EffectFields";
import { TrySkill } from "./TrySkill";

/** Undefined for a kind the engine doesn't know: a mistake in the file. */
const ruleOf = ({ do: kind }: BlockData): EffectRule | undefined => EFFECTS[kind as SkillEffectKind];
/** One the engine doesn't know shows with the used ones, to be taken out. */
const momentOf = (block: BlockData): EffectMoment => ruleOf(block)?.when ?? "use";

/** What a skill does: one line for each effect, under the moment it happens. A line opens to be changed, one at a time. */
export function SkillEffects({ id, project, actions }: FormProps) {
  const [open, setOpen] = useState<number | null>(null);
  const [isAdding, setAdding] = useState(false);
  const [isTrying, setTrying] = useState(false);
  const { data } = project.editing;
  const words = WORDS.things.skill;
  const { effects = [], cost } = thingAt(data, "skills", id);
  const blocks: readonly BlockData[] = effects.map((one) => tableOf(one) as BlockData);
  const choices: BlockChoices = { checks: idsOf(data.checks), stats: savesIn(data), conditions: conditionsIn(data), spells: idsOf(data.spells), enemies: idsOf(data.enemies) };
  const save = (next: readonly BlockData[]) => actions.run(id, [dataEdit(data, "skills", [id, "effects"], next.length > 0 ? next : null)], words.blocks);
  const add = (kind: SkillEffectKind) => {
    void save([...blocks, firstBlock(kind, choices)]);
    setAdding(false);
    setOpen(blocks.length);
  };
  const remove = (index: number) => {
    void save(blocks.filter((_, i) => i !== index));
    setOpen(null);
  };
  const moments = (Object.keys(words.moments) as EffectMoment[]).filter((moment) => blocks.some((block) => momentOf(block) === moment));

  return (
    <div className="effects">
      {blocks.length === 0 && !isAdding && <p className="hint">{words.noBlocks}</p>}
      {moments.map((moment) => (
        <FieldGroup key={moment} label={words.moments[moment]}>
          <ul className="effects__list">
            {blocks.map((block, index) => {
              if (momentOf(block) !== moment) return null;
              const rule = ruleOf(block);
              const to = block.to ?? rule?.to[0];
              const isOpen = open === index;
              return (
                <li key={index} className="effect">
                  <button type="button" className="effect__line" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : index)}>
                    <strong>{words.kinds[block.do as SkillEffectKind]?.label ?? block.do}</strong>
                    <span>{describeBlock(block, actions.nameOf)}</span>
                    <span className="effect__who">{rule?.when === "use" && to !== undefined && (words.targets[to as EffectTarget] ?? to)}</span>
                  </button>
                  {isOpen && (
                    <EffectFields {...{ id, project, actions, block, index, choices }} onChange={(next) => void save(blocks.map((one, i) => (i === index ? next : one)))} onRemove={() => remove(index)} />
                  )}
                </li>
              );
            })}
          </ul>
        </FieldGroup>
      ))}
      {isAdding && <AddEffect cost={cost} choices={choices} onPick={add} />}
      <div className="effects__end">
        <Button
          variant="outlined"
          size="sm"
          onClick={() => {
            setAdding(!isAdding);
            setOpen(null);
          }}
        >
          {!isAdding && <FontAwesomeIcon icon={faPlus} />}
          {isAdding ? words.cancelAdd : words.addBlock}
        </Button>
        {blocks.length > 0 && (
          <Button variant="outlined" size="sm" aria-expanded={isTrying} onClick={() => setTrying(!isTrying)}>
            {isTrying ? words.trial.close : words.trial.open}
          </Button>
        )}
      </div>
      {isTrying && blocks.length > 0 && <TrySkill id={id} project={project} actions={actions} />}
    </div>
  );
}
