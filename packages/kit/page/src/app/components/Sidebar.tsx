import { faBurst, faClipboardCheck, faDumbbell, faCircleCheck, faDiagramProject, faDiceD20, faFaceDizzy, faFire, faGear, faGhost, faHatWizard, faHouse, faKhanda, faLandmark, faMap, faMountainSun, faPerson, faScroll, faSignature, faSkull, faTable, faUserTie, faVenusMars, faWandMagicSparkles, type IconDefinition } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { IconButton } from "@sito/ui";
import { useStudio } from "@/shared/hooks";
import { usePlace } from "@/app/hooks/usePlace";
import { WORDS } from "@/lang";
import { addressOf, whenMayLeave, type ViewId } from "@/shared/lib";
import { Count } from "@/shared/components/Count";
import { LangPicker } from "./LangPicker";
import { Link } from "@/shared/components/Link";

const ICONS: Record<ViewId, IconDefinition> = { map: faMap, areas: faMountainSun, scenarios: faLandmark, npcs: faUserTie, quests: faScroll, enemies: faGhost, skills: faBurst, spells: faWandMagicSparkles, items: faKhanda, classes: faHatWizard, races: faPerson, genders: faVenusMars, stats: faDumbbell, checks: faClipboardCheck, damageTypes: faFire, enemyTypes: faSkull, conditions: faFaceDizzy, names: faSignature, screens: faDiagramProject, dice: faDiceD20, data: faTable, checker: faCircleCheck, settings: faGear };
/** The views by what they are about; the studio's own settings sit apart, at the bottom. */
const GROUPS: readonly { id: keyof typeof WORDS.groups; views: readonly ViewId[] }[] = [
  { id: "world", views: ["areas", "npcs", "quests", "enemies", "enemyTypes", "damageTypes", "conditions"] },
  { id: "player", views: ["stats", "checks", "races", "names", "classes", "items"] },
  { id: "abilities", views: ["skills", "spells"] },
  { id: "game", views: ["screens", "map", "dice", "data", "checker"] },
];
/** Views without a link of their own: their pages are reached from another one's (a scenario from its area). */
const UNDER: Partial<Record<ViewId, ViewId>> = { scenarios: "areas" };

export function Sidebar() {
  const { project, leave } = useStudio();
  const { view } = usePlace();
  const linkTo = (id: ViewId) => (
    <Link key={id} className="sidebar__link" href={addressOf(id)} aria-current={id === view || id === UNDER[view] ? "page" : undefined}>
      <FontAwesomeIcon icon={ICONS[id]} fixedWidth />
      {WORDS.views[id]}
      {id === "checker" && <Count of={project?.problems.length ?? 0} />}
    </Link>
  );
  return (
    <aside className="sidebar">
      <div className="sidebar__head">
        {leave && <IconButton aria-label={WORDS.changeGame} title={WORDS.changeGame} type="button" icon={<FontAwesomeIcon icon={faHouse} />} onClick={() => whenMayLeave(leave)} />}
        <h1 className="sidebar__name" title={project?.name}>{project?.name}</h1>
      </div>
      <nav className="sidebar__nav" aria-label={WORDS.parts}>
        {GROUPS.map(({ id, views }) => (
          <div key={id} className="sidebar__group" role="group" aria-labelledby={`sidebar-${id}`}>
            <h2 id={`sidebar-${id}`} className="sidebar__group-name">
              {WORDS.groups[id]}
            </h2>
            {views.map(linkTo)}
          </div>
        ))}
      </nav>
      <LangPicker />
      <nav className="sidebar__foot" aria-label={WORDS.views.settings}>
        {linkTo("settings")}
      </nav>
    </aside>
  );
}
