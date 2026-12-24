import { faBars, faBurst, faCircleCheck, faFont, faGhost, faHatWizard, faKhanda, faLandmark, faMap, faMountainSun, faTable, type IconDefinition } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useStudio } from "@/shared/hooks";
import { usePlace } from "@/app/hooks/usePlace";
import { WORDS } from "@/lang";
import { addressOf, type ViewId } from "@/shared/lib";
import { Count } from "@/shared/components/Count";
import { LangPicker } from "./LangPicker";
import { StudioSettings } from "./StudioSettings";
import { Link } from "@/shared/components/Link";

const ICONS: Record<ViewId, IconDefinition> = { map: faMap, areas: faMountainSun, scenarios: faLandmark, enemies: faGhost, enemySkills: faBurst, items: faKhanda, classes: faHatWizard, texts: faFont, menus: faBars, data: faTable, checker: faCircleCheck };
const VIEW_IDS = Object.keys(WORDS.views) as ViewId[];
/** Views shown inside another one in the sidebar: scenarios belong to areas. */
const PARENTS: Partial<Record<ViewId, ViewId>> = { scenarios: "areas" };

export function Sidebar() {
  const { project } = useStudio();
  const { view } = usePlace();
  return (
    <aside className="sidebar">
      <h1 className="sidebar__name">{project?.name}</h1>
      <nav className="sidebar__nav" aria-label={WORDS.parts}>
        {VIEW_IDS.map((id) => (
          <Link key={id} className={PARENTS[id] ? "sidebar__link sidebar__link--child" : "sidebar__link"} href={addressOf(id)} aria-current={id === view ? "page" : undefined}>
            <FontAwesomeIcon icon={ICONS[id]} fixedWidth />
            {WORDS.views[id]}
            {id === "checker" && <Count of={project?.problems.length ?? 0} />}
          </Link>
        ))}
      </nav>
      <LangPicker />
      <StudioSettings />
    </aside>
  );
}
