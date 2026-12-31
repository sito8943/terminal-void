import { nameOf } from "@/features/screens/ScreensView/utils";
import { Link } from "@/shared/components";
import { addressOf } from "@/shared/lib";

export const ScreenLink = ({ id }: { id: string }) => <Link href={addressOf("screens", id)}>{nameOf(id)}</Link>;
