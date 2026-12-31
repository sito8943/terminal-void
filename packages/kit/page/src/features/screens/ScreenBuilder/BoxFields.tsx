import type { BoxLook } from "@terminal-void/look";
import { Button } from "@sito/ui";
import { ColorField, FieldGroup, NumberField, RangeField } from "@/shared/components/core";
import { WORDS } from "@/lang";
import { MAX_RADIUS } from "./constants";
import { changedBox, joinColor, splitColor } from "./utils";

interface BoxFieldsProps {
  name: string;
  box: BoxLook | undefined;
  onBox: (box: BoxLook | null) => void;
}

/** The background (color and opacity) and the radius of a box. */
export function BoxFields({ name, box, onBox }: BoxFieldsProps) {
  const words = WORDS.layout;
  const { hex, opacity } = splitColor(box?.background);
  return (
    <FieldGroup label={name}>
      <ColorField label={words.background} hint={box?.background === undefined ? words.notSet : undefined} value={hex} onCommit={(color) => onBox(changedBox(box, { background: joinColor(color, opacity) }))} />
      <RangeField label={words.opacity} value={opacity} min={0} max={100} unit="%" onCommit={(share) => onBox(changedBox(box, { background: joinColor(hex, share) }))} />
      <NumberField
        label={words.radius}
        value={box?.radius ?? null}
        min={0}
        max={MAX_RADIUS}
        invalidText={WORDS.number(0, MAX_RADIUS)}
        onCommit={(radius) => onBox(changedBox(box, { radius }))}
      />
      <Button type="button" variant="outlined" disabled={box === undefined} onClick={() => onBox(null)}>
        {words.reset(name)}
      </Button>
    </FieldGroup>
  );
}
