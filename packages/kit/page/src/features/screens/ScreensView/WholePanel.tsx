import { SidePanel } from "@/shared/components";
import { WholeGame } from "@/features/screens/components/WholeGame";
import type { MenusActions } from "@/features/screens/hooks/useMenus";
import { WORDS } from "@/lang";
import type { Menus, Problem } from "@/shared/lib";

interface WholePanelProps {
  menus: Menus;
  actions: MenusActions;
  problems: readonly Problem[];
  onClose: () => void;
}

/** What is the same on every screen, while none is open. */
export const WholePanel = ({ menus, actions, problems, onClose }: WholePanelProps) => (
  <SidePanel title={WORDS.screens.whole} closeLabel={WORDS.closePanel} onClose={onClose}>
    <WholeGame menus={menus} actions={actions} problems={problems} />
  </SidePanel>
);
