import { WORDS } from "@/lang";
import { idsOf, scoresOf } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { UsedBy } from "./UsedBy";

/** An stat is only its names: here, the classes and races that have a score or a bonus in it. */
export function StatForm({ id, project, actions }: FormProps) {
  const { data } = project.editing;
  const groups = (["classes", "races"] as const).map((table) => ({ label: WORDS.views[table], table, ids: idsOf(data[table]).filter((one) => id in scoresOf(data, table, one)) }));
  return <UsedBy groups={groups} project={project} actions={actions} />;
}
