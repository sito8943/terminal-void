import { WORDS } from "@/lang";
import { FieldGroup, Link } from "@/shared/components";
import { addressOf, type ViewId } from "@/shared/lib";

/** The parts of the studio where the things a screen shows are written. */
export function ThingsTab({ things }: { things: readonly ViewId[] }) {
  return (
    <FieldGroup label={WORDS.screens.things} info={WORDS.screens.thingsHint}>
      <ul className="screen-panel__links">
        {things.map((view) => (
          <li key={view}>
            <Link href={addressOf(view)}>{WORDS.views[view]}</Link>
          </li>
        ))}
      </ul>
    </FieldGroup>
  );
}
