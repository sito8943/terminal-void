import type { ThingActions } from "@/features/things/hooks/useThings";
import type { Path, Project } from "@/shared/lib";

export interface FormProps {
  id: string;
  project: Project;
  actions: ThingActions;
}

/** The form of one, or only one part of it: a tab of its page. */
export interface PartProps extends FormProps {
  part?: string;
}

/** A field that is one value of the open thing. */
export interface ThingFieldProps extends FormProps {
  path: Path;
  label: string;
  hint?: string;
  /** Said by an icon next to the label. */
  info?: string;
}

/** How a table's cards look: a big picture in a round well, a picture across the top, or a small one at the side. */
export type ThingShape = "portrait" | "banner" | "row";

/** One picture slot of a thing: the id of its file and, when it is one of several (a class's portrait per gender), whose it is. */
export interface Portrait {
  pictureId: string;
  label?: string;
  /** Its address, if it has one. */
  picture?: string;
}
