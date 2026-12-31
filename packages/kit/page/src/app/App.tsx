import { LoadError, Skeleton } from "@sito/ui";
import { useEffect, useState, type ComponentType } from "react";
import { Sidebar } from "@/app/components/Sidebar";
import { TopBar } from "@/app/components/TopBar";
import { useStudio } from "@/shared/hooks";
import { TopBarSlot } from "@/shared/providers";
import { usePlace } from "@/app/hooks/usePlace";
import { WORDS } from "@/lang";
import { THING_TABLES, type ViewId, type ViewProps } from "@/shared/lib";
import { CheckerView } from "@/features/checker";
import { DataView } from "@/features/data";
import { DiceView } from "@/features/dice";
import { MapView } from "@/features/map";
import { NamesView } from "@/features/names";
import { ScreensView } from "@/features/screens";
import { SettingsView } from "@/features/settings";
import { ThingsView } from "@/features/things";

/** They fill the screen, and each of their parts scrolls by itself. */
const WHOLE: readonly ViewId[] = ["map", "screens", ...THING_TABLES];
const VIEWS: Record<ViewId, ComponentType<ViewProps>> = { map: MapView, areas: ThingsView, scenarios: ThingsView, npcs: ThingsView, quests: ThingsView, enemies: ThingsView, skills: ThingsView, spells: ThingsView, items: ThingsView, classes: ThingsView, races: ThingsView, genders: ThingsView, stats: ThingsView, checks: ThingsView, damageTypes: ThingsView, enemyTypes: ThingsView, conditions: ThingsView, names: NamesView, screens: ScreensView, dice: DiceView, data: DataView, checker: CheckerView, settings: SettingsView };

export function App() {
  const { project, loadError, reload } = useStudio();
  const { view, item } = usePlace();
  const View = VIEWS[view];
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    if (project) document.title = WORDS.pageTitle(project.name);
  }, [project]);

  return (
    <div className="shell">
      <Sidebar />
      <TopBar slot={setSlot} />
      <TopBarSlot value={slot}>
        {/* Another part starts at its top. */}
        <main key={view} className={project && WHOLE.includes(view) ? "shell__view" : "shell__view shell__view--page"}>
          {loadError && <LoadError message={loadError} retryLabel={WORDS.retry} onRetry={reload} />}
          {project ? <View project={project} view={view} item={item} /> : !loadError && <Skeleton variant="rows" count={6} label={WORDS.loading} />}
        </main>
      </TopBarSlot>
    </div>
  );
}
