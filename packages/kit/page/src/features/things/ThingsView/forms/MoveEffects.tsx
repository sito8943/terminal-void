import { faPlus } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button } from "@sito/ui";
import { EFFECTS, type EffectKind, type EffectMoment, type EffectRule, type EffectTarget } from "@terminal-void/engine";
import { useState } from "react";
import { FieldGroup } from "@/shared/components";
import { WORDS } from "@/lang";
import { conditionsIn, dataEdit, firstBlock, idsOf, neededBy, savesIn, tableOf, thingAt, type BlockChoices, type BlockData, type Edit, type MoveTable } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { describeBlock } from "@/features/things/ThingsView/utils";
import { AddEffect } from "./AddEffect";
import { EffectFields } from "./EffectFields";
import { TryMove } from "./TryMove";

/** Undefined for a kind the engine doesn't know: a mistake in the file. */
const ruleOf = ({ do: kind }: BlockData): EffectRule | undefined => EFFECTS[kind as EffectKind];
/** What it says, or the usual one of its kind. One the engine doesn't know shows with the used ones, to be taken out. */
function momentOf(block: BlockData): EffectMoment {
  const rule = ruleOf(block);
  return rule?.when.find((one) => rule.when.length > 1 && one === block.when) ?? rule?.when[0] ?? "use";
}

/** The moments an effect can move to: on a hit when some damage can land, at the end of a turn when the spell is kept up. */
const momentsFor = (block: BlockData, blocks: readonly BlockData[], isKept: boolean): readonly EffectMoment[] =>
  (ruleOf(block)?.when ?? []).filter((one) => one === momentOf(block) || (one === "hit" ? blocks.some((other) => other.do === "damage") : one !== "turnEnd" || isKept));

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
  const add = (kind: EffectKind) => {
    void save([...blocks, firstBlock(kind, choices, table)], neededBy(data, table, id, kind));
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
                    <span className="effect__who">{rule?.when[0] === "use" && to !== undefined && (words.targets[to as EffectTarget] ?? to)}</span>
                  </button>
                  {isOpen && (
                    <EffectFields {...{ table, id, project, actions, block, index, choices }} moments={momentsFor(block, blocks, isKept)} onChange={(next) => void save(blocks.map((one, i) => (i === index ? next : one)))} onRemove={() => remove(index)} />
                  )}
                </li>
              );
            })}
          </ul>
        </FieldGroup>
      ))}
      {isAdding && <AddEffect table={table} isUsed={isUsed} has={blocks.map((block) => String(block.do))} choices={choices} onPick={add} />}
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
