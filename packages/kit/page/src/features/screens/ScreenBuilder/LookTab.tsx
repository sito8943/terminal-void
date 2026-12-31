import { SongBox } from "@/features/screens/components/SongBox";
import { SHARED_BACKGROUNDS } from "@/features/screens/constants";
import type { MenusActions } from "@/features/screens/hooks/useMenus";
import { nameOf } from "@/features/screens/ScreensView/utils";
import type { Screen } from "@/features/screens/types";
import type { Menus, Project } from "@/shared/lib";
import type { ComponentProps } from "react";
import { BackgroundSettings } from "./BackgroundSettings";

interface LookTabProps {
  screen: Screen;
  project: Project;
  menus: Menus | null;
  actions: MenusActions | undefined;
  background: ComponentProps<typeof BackgroundSettings>;
}

/** What is chosen about the screen's background, and its song. */
export function LookTab({ screen, project, menus, actions, background }: LookTabProps) {
  // A song is of the whole screen: the shared key of its steps when it has one, else every part of it.
  const shared = screen.backgrounds.filter((id) => SHARED_BACKGROUNDS.includes(id));
  const songKeys = shared.length > 0 ? shared : screen.backgrounds;
  return (
    <>
      <BackgroundSettings {...background} />
      {actions && menus && (
        <div className="screen-media__panel screen-song">
          <div className="screen-media__row">
            <SongBox screenKey={songKeys[0] ?? ""} name={nameOf(screen.id)} shared={songKeys[0] === "newHero"} songs={menus.songs} files={project.editing.songs} onSong={(_, id) => actions.setPageSong(songKeys, screen.backgrounds, id)} />
          </div>
        </div>
      )}
    </>
  );
}
