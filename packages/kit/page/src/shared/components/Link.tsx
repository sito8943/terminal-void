import type { ComponentPropsWithRef, MouseEvent } from "react";
import { goTo } from "@/shared/lib";

/** A link to another part of the studio. With a key to open it elsewhere, the browser does it. */
export function Link({ href, onClick, ...rest }: ComponentPropsWithRef<"a"> & { href: string }) {
  const follow = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    goTo(href);
  };
  return <a {...rest} href={href} onClick={follow} />;
}
