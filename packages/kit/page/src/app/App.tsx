import { LoadError, Skeleton } from "@sito/ui";
import { useEffect, useRef, type ComponentType } from "react";
import { Sidebar } from "@/app/components/Sidebar";
import { TopBar } from "@/app/components/TopBar";
import { useStudio } from "@/shared/hooks";
import { usePlace } from "@/app/hooks/usePlace";
import { WORDS } from "@/lang";
import { addressOf, THING_TABLES, type ViewId, type ViewProps } from "@/shared/lib";
import { CheckerView } from "@/features/checker";
import { DataView } from "@/features/data";
import { MapView } from "@/features/map";
import { MenusView } from "@/features/menus";
import { SettingsView } from "@/features/settings";
import { TextsView } from "@/features/texts";
import { backFrom, ThingsView } from "@/features/things";

/** They fill the screen, and each of their parts scrolls by itself. */
const WHOLE: readonly ViewId[] = ["map", ...THING_TABLES];
const VIEWS: Record<ViewId, ComponentType<ViewProps>> = { map: MapView, areas: ThingsView, scenarios: ThingsView, enemies: ThingsView, skills: ThingsView, spells: ThingsView, items: ThingsView, classes: ThingsView, races: ThingsView, texts: TextsView, menus: MenusView, data: DataView, checker: CheckerView, settings: SettingsView };

export function App() {
  const { project, loadError, reload } = useStudio();
  const { view, item } = usePlace();
  const View = VIEWS[view];
  // Settings go back to wherever they were opened from.
  const before = useRef(addressOf("map"));
  useEffect(() => {
    if (view !== "settings") before.current = window.location.pathname;
  }, [view, item]);
  const back = view === "settings" ? { href: before.current, label: WORDS.back } : backFrom(view, item);

  useEffect(() => {
    if (project) document.title = WORDS.pageTitle(project.name);
  }, [project]);

  return (
    <div className="shell">
      <Sidebar />
      <TopBar back={back} />
      {/* Another part starts at its top. */}
      <main key={view} className={project && WHOLE.includes(view) ? "shell__view" : "shell__view shell__view--page"}>
        {loadError && <LoadError message={loadError} retryLabel={WORDS.retry} onRetry={reload} />}
        {project ? <View project={project} view={view} item={item} /> : !loadError && <Skeleton variant="rows" count={6} label={WORDS.loading} />}
      </main>
    </div>
  );
}
