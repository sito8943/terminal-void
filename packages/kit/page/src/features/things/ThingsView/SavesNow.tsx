import type { ReactNode } from "react";
import { useThings, type ThingActions } from "@/features/things/hooks/useThings";
import { useStudio } from "@/shared/hooks";
import type { Project, ThingTable } from "@/shared/lib";
import { StudioContext } from "@/shared/providers/StudioContext";

interface SavesNowProps {
  table: ThingTable;
  /** With the game as the files have it, and what writes in them. */
  children: (project: Project, actions: ThingActions) => ReactNode;
}

function WithActions({ project, table, children }: SavesNowProps & { project: Project }) {
  return children(project, useThings(project, table));
}

function WithFiles({ table, children }: SavesNowProps) {
  const { project } = useStudio();
  return project ? <WithActions project={project} table={table}>{children}</WithActions> : null;
}

/** What is in it writes in the files at once, also on a page that keeps its own changes until its Save (a dialog of its own). */
export function SavesNow({ table, children }: SavesNowProps) {
  const studio = useStudio();
  return (
    <StudioContext value={studio.files ?? studio}>
      <WithFiles table={table}>{children}</WithFiles>
    </StudioContext>
  );
}
