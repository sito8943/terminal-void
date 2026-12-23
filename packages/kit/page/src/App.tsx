import { LoadError, Skeleton } from "@sito/ui";
import { useEffect, type ComponentType } from "react";
import { Sidebar, TopBar } from "./components";
import { usePlace, useStudio } from "./hooks";
import { WORDS } from "./lang";
import type { ViewId, ViewProps } from "./lib";
import { CheckerView, DataView, MapView, MenusView, TextsView } from "./views";

const VIEWS: Record<ViewId, ComponentType<ViewProps>> = { map: MapView, texts: TextsView, menus: MenusView, data: DataView, checker: CheckerView };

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
      <main key={view} className={project && view === "map" ? "shell__view" : "shell__view shell__view--page"}>
        {loadError && <LoadError message={loadError} retryLabel={WORDS.retry} onRetry={reload} />}
        {project ? <View project={project} item={item} /> : !loadError && <Skeleton variant="rows" count={6} label={WORDS.loading} />}
      </main>
    </div>
  );
}
