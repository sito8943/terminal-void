import { useThings } from "@/features/things/hooks/useThings";
import type { Project, ThingTable } from "@/shared/lib";
import { ThingFields } from "./ThingFields";

/** The form of one thing, with the actions of where it is shown: under the page's kept changes, they keep and don't write. */
export function DetailFields({ table, id, project }: { table: ThingTable; id: string; project: Project }) {
  const actions = useThings(project, table);
  return <ThingFields id={id} project={project} actions={actions} isTabbed />;
}
