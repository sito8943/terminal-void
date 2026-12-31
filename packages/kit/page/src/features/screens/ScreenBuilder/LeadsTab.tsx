import { faBolt } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { screensTo } from "@/features/screens/utils";
import type { Screen } from "@/features/screens/types";
import { optionName, WORDS } from "@/lang";
import { FieldGroup } from "@/shared/components";
import { ScreenLink } from "./ScreenLink";

/** Where a screen is opened from, and where it leads. */
export function LeadsTab({ screen }: { screen: Screen }) {
  const words = WORDS.screens;
  const from = screensTo(screen.id);
  const byItself = screen.goes.filter(({ by }) => by === undefined);
  const byOption = screen.goes.filter((way): way is typeof way & { by: string } => way.by !== undefined);
  return (
    <>
      {from.length > 0 && (
        <FieldGroup label={words.from}>
          <ul className="screen-panel__links">
            {from.map(({ id }) => (
              <li key={id}>
                <ScreenLink id={id} />
              </li>
            ))}
          </ul>
        </FieldGroup>
      )}
      {byOption.length > 0 && (
        <FieldGroup label={words.opens}>
          <ul className="screen-panel__links">
            {byOption.map(({ by, to }) => (
              <li key={`${by}\n${to}`}>
                {optionName(by)} → <ScreenLink id={to} />
              </li>
            ))}
          </ul>
        </FieldGroup>
      )}
      {byItself.length > 0 && (
        <FieldGroup label={words.byItselfTitle}>
          <ul className="screen-panel__links">
            {byItself.map(({ to }) => (
              <li key={to}>
                <FontAwesomeIcon icon={faBolt} /> <ScreenLink id={to} />
              </li>
            ))}
          </ul>
        </FieldGroup>
      )}
    </>
  );
}
