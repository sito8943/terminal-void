import { LoadError, Skeleton } from "@sito/ui";
import { useEffect } from "react";
import { Header } from "./components";
import { usePlace, useStudio } from "./hooks";
import { WORDS } from "./lang";
import type { ViewId } from "./lib";
import { CheckerView, DataView, MenusView, TextsView } from "./views";

const VIEWS: Record<ViewId, typeof TextsView> = { texts: TextsView, menus: MenusView, data: DataView, checker: CheckerView };

export function App() {
  const { project, loadError, reload } = useStudio();
  const { view, group } = usePlace();
  const View = VIEWS[view];

  useEffect(() => {
    if (project) document.title = WORDS.pageTitle(project.name);
  }, [project]);

  return (
    <>
      <Header />
      <main>
        {loadError && <LoadError message={loadError} retryLabel={WORDS.retry} onRetry={reload} />}
        {project ? <View project={project} group={group} /> : !loadError && <Skeleton variant="rows" count={6} label={WORDS.loading} />}
      </main>
    </>
  );
}
