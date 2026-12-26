import { WORDS } from "@/lang";
import type { FormProps } from "@/features/things/ThingsView/types";
import { DefaultSwitch } from "./DefaultSwitch";

/** A gender is only its name: here, whether heroes start with it, and what having genders changes. */
export function GenderForm(props: FormProps & { part?: string }) {
  return (
    <>
      <DefaultSwitch {...props} />
      <p className="hint">{WORDS.things.gender.about}</p>
    </>
  );
}
