import { faPlus } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button } from "@sito/ui";
import type { EffectKind, EffectMoment, EffectTarget } from "@terminal-void/engine";
import { useState } from "react";
import { FieldGroup } from "@/shared/components";
import { WORDS } from "@/lang";
import { conditionsIn, dataEdit, firstBlock, idsOf, momentOf, momentsFor, neededBy, ruleOf, savesIn, tableOf, thingAt, type BlockChoices, type BlockData, type Edit, type MoveTable } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { describeBlock } from "@/features/things/ThingsView/utils";
import { AddEffect } from "./AddEffect";
import { EffectFields } from "./EffectFields";
import { TryMove } from "./TryMove";

interface MoveEffectsProps extends FormProps {
  table: MoveTable;
}

/** What a skill or a spell does: one line for each effect, under the moment it happens. A line opens to be changed, one at a time. */
export function MoveEffects({ table, id, project, actions }: MoveEffectsProps) {
  const [open, setOpen] = useState<number | null>(null);
  const [isAdding, setAdding] = useState(false);
  const [isTrying, setTrying] = useState(false);
  const { data } = project.editing;
  const words = WORDS.things.skill;
  const row = thingAt(data, table, id);
  const { effects = [] } = row;
  // Nobody uses a passive skill or a reaction: first what works by itself.
  const isUsed = table === "skills" ? row.cost !== "passive" && row.cost !== "reaction" : !("reaction" in row && row.reaction === true);
  // What a reaction spell does happens when the hero is hit, not when they pick it.
  const isAnswer = table === "spells" && !isUsed;
  const isKept = "concentration" in row && row.concentration === true;
  const blocks: readonly BlockData[] = effects.map((one) => tableOf(one) as BlockData);
  const choices: BlockChoices = { checks: idsOf(data.checks), stats: savesIn(data), conditions: conditionsIn(data), spells: idsOf(data.spells), enemies: idsOf(data.enemies) };
  const save = (next: readonly BlockData[], also: readonly Edit[] = []) => actions.run(id, [dataEdit(data, table, [id, "effects"], next.length > 0 ? next : null), ...also], words.blocks);
  const add = (kind: EffectKind, moment: EffectMoment) => {
    const block = firstBlock(kind, choices, table, moment);
    void save([...blocks, block], neededBy(data, table, id, block));
    setAdding(false);
    setOpen(blocks.length);
  };
  const change = (index: number, next: BlockData) => save(blocks.map((one, i) => (i === index ? next : one)), neededBy(data, table, id, next));
  const remove = (index: number) => {
    void save(blocks.filter((_, i) => i !== index));
    setOpen(null);
  };
  const moments = (Object.keys(words.moments) as EffectMoment[]).filter((moment) => blocks.some((block) => momentOf(block) === moment));

  return (
    <div className="effects">
      {blocks.length === 0 && !isAdding && <p className="hint">{words.noBlocks}</p>}
      {moments.map((moment) => (
        <FieldGroup key={moment} label={words.moments[isAnswer && moment === "use" ? "hurt" : moment]}>
          <ul className="effects__list">
            {blocks.map((block, index) => {
              if (momentOf(block) !== moment) return null;
              const rule = ruleOf(block);
              const to = block.to ?? rule?.to[0];
              const isOpen = open === index;
              return (
                <li key={index} className="effect">
                  <button type="button" className="effect__line" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : index)}>
                    <strong>{words.kinds[block.do as EffectKind]?.label ?? block.do}</strong>
                    <span>{describeBlock(block, actions.nameOf)}</span>
                    <span className="effect__who">{(moment === "use" || (rule?.to.length ?? 0) > 1) && to !== undefined && (words.targets[to as EffectTarget] ?? to)}</span>
                  </button>
                  {isOpen && (
                    <EffectFields {...{ table, id, project, actions, block, index, choices }} moments={momentsFor(block, blocks, table, { isUsed: isUsed || isAnswer, isKept })} onChange={(next) => void change(index, next)} onRemove={() => remove(index)} />
                  )}
                </li>
              );
            })}
          </ul>
        </FieldGroup>
      ))}
      {isAdding && <AddEffect table={table} isUsed={isUsed} isReaction={isAnswer || ("cost" in row && row.cost === "reaction")} has={blocks} choices={choices} onPick={add} />}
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
      {isTrying && blocks.length > 0 && <TryMove table={table} id={id} project={project} actions={actions} />}
    </div>
  );
}
