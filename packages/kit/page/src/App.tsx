import { LoadError, Skeleton } from "@sito/ui";
import { useEffect, type ComponentType } from "react";
import { Sidebar, TopBar } from "./components";
import { usePlace, useStudio } from "./hooks";
import { WORDS } from "./lang";
import { THING_TABLES, type ViewId, type ViewProps } from "./lib";
import { CheckerView, DataView, MapView, MenusView, TextsView, ThingsView } from "./views";

/** They fill the screen, and each of their parts scrolls by itself. */
const WHOLE: readonly ViewId[] = ["map", ...THING_TABLES];
const VIEWS: Record<ViewId, ComponentType<ViewProps>> = { map: MapView, areas: ThingsView, scenarios: ThingsView, enemies: ThingsView, enemySkills: ThingsView, items: ThingsView, classes: ThingsView, texts: TextsView, menus: MenusView, data: DataView, checker: CheckerView };

export function App() {
  const { project, loadError, reload } = useStudio();
  const { view, item } = usePlace();
  const View = VIEWS[view];

  useEffect(() => {
    if (project) document.title = WORDS.pageTitle(project.name);
  }, [project]);

  return (
    <div className="shell">
      <Sidebar />
      <TopBar />
      {/* Another part starts at its top. */}
      <main key={view} className={project && WHOLE.includes(view) ? "shell__view" : "shell__view shell__view--page"}>
        {loadError && <LoadError message={loadError} retryLabel={WORDS.retry} onRetry={reload} />}
        {project ? <View project={project} view={view} item={item} /> : !loadError && <Skeleton variant="rows" count={6} label={WORDS.loading} />}
      </main>
    </div>
  );
}
