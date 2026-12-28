import { faArrowLeft, faArrowRight, faArrowUp } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { IconButton, Tooltip } from "@sito/ui";
import { useEffect, useMemo, useState } from "react";
import { PathCrumbs, PathInput, type PathItem } from "@/shared/components";
import { useStudio } from "@/shared/hooks";
import { useHistory } from "@/app/hooks/useHistory";
import { usePathShortcuts } from "@/app/hooks/usePathShortcuts";
import { usePlace } from "@/app/hooks/usePlace";
import { WORDS } from "@/lang";
import { addressOf, crumbsOf, goBack, goForward, goTo, loadRecent, addressesOf, placeWritten, saveRecent, suggest, typedOf, upFrom, withRecent, type Place } from "@/shared/lib";

const IS_MAC = typeof navigator !== "undefined" && /mac|iphone|ipad/i.test(navigator.platform);
const KEYS = { back: "Alt+←", forward: "Alt+→", up: "Esc, Alt+↑", path: IS_MAC ? "⌘P" : "Ctrl+P" };
const LIMIT = 10;

const toItem = ({ address, name, typed }: Place): PathItem => ({ key: address, label: name, hint: typed });

/** Back, forward and up, then where one is as crumbs; pressing the empty part (or Cmd/Ctrl + P) writes the address instead, with the places to pick. */
export function PathBar() {
  const { project } = useStudio();
  const place = usePlace();
  const { canBack, canForward } = useHistory();
  const [recent, setRecent] = useState(loadRecent);
  // Where the address was being written: any other place goes back to crumbs by itself.
  const [writingAt, setWritingAt] = useState<string>();

  const here = addressOf(place.view, place.item);
  const up = upFrom(here);
  const writing = writingAt === here;
  const source = project?.editing;
  const places = useMemo(() => (source ? addressesOf(source) : []), [source]);

  useEffect(() => {
    setRecent((list) => {
      const next = withRecent(list, here);
      saveRecent(next);
      return next;
    });
  }, [here]);

  const goUp = () => up !== undefined && goTo(up);
  usePathShortcuts({ back: goBack, forward: goForward, up: goUp, focusPath: () => setWritingAt(here) });

  const words = WORDS.path;
  const buttons = [
    { label: words.back, key: KEYS.back, icon: faArrowLeft, enabled: canBack, run: goBack },
    { label: words.forward, key: KEYS.forward, icon: faArrowRight, enabled: canForward, run: goForward },
    { label: words.up, key: KEYS.up, icon: faArrowUp, enabled: up !== undefined, run: goUp },
  ];

  const recentItems = recent.filter((address) => address !== here).flatMap((address) => places.find((one) => one.address === address) ?? []).map(toItem);
  const go = (typed: string, picked: PathItem | undefined) => {
    const target = picked?.key ?? placeWritten(places, typed)?.address ?? suggest(places, typed, 1)[0]?.address;
    if (target !== undefined) goTo(target);
  };

  return (
    <div className="pathbar">
      <div className="pathbar__buttons">
        {buttons.map(({ label, key, icon, enabled, run }) => (
          <Tooltip key={label} label={words.withKey(label, key)}>
            <IconButton aria-label={words.withKey(label, key)} icon={<FontAwesomeIcon icon={icon} />} disabled={!enabled} onClick={run} />
          </Tooltip>
        ))}
      </div>
      {writing ? (
        <PathInput
          value={typedOf(place)}
          label={words.goTo}
          placeholder={words.goTo}
          recentLabel={words.recent}
          recent={recentItems}
          suggest={(text) => suggest(places, text, LIMIT).map(toItem)}
          onGo={go}
          onExit={() => setWritingAt(undefined)}
        />
      ) : (
        <PathCrumbs
          label={words.bar}
          crumbs={(source ? crumbsOf(source, place) : []).map(({ label, address }) => ({ key: address, label }))}
          onOpen={goTo}
          onEdit={() => setWritingAt(here)}
        />
      )}
    </div>
  );
}
