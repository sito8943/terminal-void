import type { ThingActions } from "@/features/things/hooks/useThings";
import type { Path, Project } from "@/shared/lib";

export interface FormProps {
  id: string;
  project: Project;
  actions: ThingActions;
}

/** A field that is one value of the open thing. */
export interface ThingFieldProps extends FormProps {
  path: Path;
  label: string;
  hint?: string;
}
