import { EmptyState } from "@sito/ui";
import type { CSSProperties } from "react";
import { OptionRow, useMenus, WholeGame } from "@/features/screens";
import { OPTION_GROUPS, WORDS } from "@/lang";
import type { Menus, ViewProps } from "@/shared/lib";

/** The game's own colors, for the samples. */
const colorsOf = ({ colors: { bg, accent } }: Menus) => ({ "--game-bg": bg, "--game-accent": accent }) as CSSProperties;

function Editor({ menus, problems }: { menus: Menus; problems: ViewProps["project"]["problems"] }) {
  const actions = useMenus(menus);
  const words = WORDS.menus;
  // An option the engine adds later still shows.
  const known = OPTION_GROUPS.flatMap(([, names]) => Object.keys(names));
  const others = Object.keys(menus.icons).filter((id) => !known.includes(id));
  const groups = [...OPTION_GROUPS, [words.others, Object.fromEntries(others.map((id) => [id, id]))] as const];

  return (
    <div style={colorsOf(menus)}>
      <h2>{words.whole}</h2>
      <WholeGame menus={menus} actions={actions} problems={problems} />
      {groups.map(([title, names]) => {
        const options = Object.entries(names).filter(([id]) => Object.hasOwn(menus.icons, id));
        if (options.length === 0) return null;
        return (
          <section key={title}>
            <h2>{title}</h2>
            {options.map(([id, name]) => (
              <OptionRow key={id} id={id} name={name} menus={menus} usual={actions.usual} problems={problems} onOption={actions.setOption} onCamp={actions.setCamp} />
            ))}
          </section>
        );
      })}
    </div>
  );
}

/** How the menus of the game look: icons, what is only in camp, and auto-save. */
export function MenusView({ project: { editing, problems } }: ViewProps) {
  if (!editing.menus) return <EmptyState title={WORDS.menus.broken} />;
  return <Editor menus={editing.menus} problems={problems} />;
}
