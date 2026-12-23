import { Button } from "@sito/ui";
import { DiceField, FieldGroup, NumberField } from "../../../components";
import { WORDS } from "../../../lang";
import { inGame, setEffect, setInGame, thingAt } from "../../../lib";
import type { FormProps } from "../types";

export function ItemForm({ id, project, actions }: FormProps) {
  const { data, texts } = project.editing;
  const words = WORDS.things.item;
  const effect = thingAt(data, "items", id).effect ?? {};
  const price = inGame(data, "shopItems", id);
  const count = inGame(data, "starterPotions");
  const carried = inGame(data, "potionItem");

  return (
    <>
      <FieldGroup label={words.effect}>
        <p className="hint">{words.effectHint}</p>
        <div className="numbers">
          {(["hp", "mp"] as const).map((kind) => (
            // It has to do something: the only one it has can't be emptied.
            <DiceField
              key={kind}
              label={words.kinds[kind]}
              data-key={kind}
              isRequired={!effect[kind === "hp" ? "mp" : "hp"]}
              value={effect[kind] ?? ""}
              onCommit={(dice) => actions.run(id, setEffect(data, texts, id, kind, dice), words.kinds[kind])}
            />
          ))}
        </div>
      </FieldGroup>
      <NumberField
        label={words.price}
        hint={words.priceHint}
        data-key="price"
        value={typeof price === "number" ? price : null}
        min={0}
        invalidText={WORDS.number(0, undefined)}
        onCommit={(next) => actions.run(id, setInGame(data, ["shopItems", id], next), words.price)}
      />
      <FieldGroup label={words.carried}>
        {carried === id ? (
          <NumberField
            label={words.count}
            data-key="count"
            value={typeof count === "number" ? count : null}
            min={0}
            max={99}
            isRequired
            invalidText={WORDS.number(0, 99)}
            onCommit={(next) => actions.run(id, setInGame(data, ["starterPotions"], next), words.carried)}
          />
        ) : (
          <>
            {typeof carried === "string" && <p className="hint">{words.otherCarried(actions.nameOf(carried))}</p>}
            <div>
              <Button variant="outlined" onClick={() => void actions.run(id, setInGame(data, ["potionItem"], id), words.carried)}>
                {words.carry}
              </Button>
            </div>
          </>
        )}
      </FieldGroup>
    </>
  );
}
