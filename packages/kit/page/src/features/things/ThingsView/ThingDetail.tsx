import { faTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button } from "@sito/ui";
import { useStaging } from "@/features/things/hooks/useStaging";
import { UndoTools } from "@/shared/components";
import { useStudio } from "@/shared/hooks";
import { StudioContext } from "@/shared/providers/StudioContext";
import { WORDS } from "@/lang";
import { nameIn } from "@/shared/lib";
import { PictureWell } from "./PictureWell";
import { DetailFields } from "./DetailFields";
import { SaveBar } from "./SaveBar";
import { BossMark } from "./BossMark";
import { ProblemsCount } from "./ProblemsCount";
import { badgesOf, factsOf, isBossOf, problemsOfThing } from "./utils";
import type { FormProps, Portrait, ThingShape } from "./types";

interface ThingDetailProps extends FormProps {
  shape: ThingShape;
  portraits: readonly Portrait[];
  onDelete: () => void;
}

/** One enemy, area, class or quest in a page of its own: its picture big (if it has one), what to know of it, and its form. Without auto-save, its changes wait for Save. */
export function ThingDetail({ shape, portraits, onDelete, id, project, actions }: ThingDetailProps) {
  const { autoSave } = useStudio();
  const name = actions.nameOf(id);
  const staging = useStaging(project, name);
  // What the page shows: with changes waiting, those.
  const shown = autoSave ? project : staging.shown;
  // Names from what it shows too: one added and not saved yet has its name already.
  const facts = factsOf(shown, actions.table, id, (one, from = actions.table) => nameIn(shown.editing.texts, shown.editing.lang, from, one));
  const badges = badgesOf(shown, actions.table, id);
  const isBoss = isBossOf(shown, actions.table, id);
  return (
    <article className={`detail detail--${shape}`} aria-label={name}>
      <header className="detail__head">
        {portraits.length > 0 && (
          <div className={portraits.length > 1 ? "detail__portraits" : "detail__portraits detail__portraits--one"}>
            {portraits.map(({ pictureId, label, picture }) => (
              <PictureWell key={pictureId} table={actions.table} pictureId={pictureId} name={name} label={label} picture={picture} />
            ))}
          </div>
        )}
        <div className="detail__heading">
          <h1 className="detail__title">
            {name}
            <ProblemsCount problems={problemsOfThing(project, actions.table, id)} />
          </h1>
          <code className="hint">{id}</code>
          <div className="detail__tools" role="group" aria-label={WORDS.history}>
            {autoSave ? (
              <UndoTools />
            ) : (
              // Without auto-save, what waits on this page is taken back first.
              <StudioContext value={staging.studio}>
                <UndoTools />
              </StudioContext>
            )}
          </div>
          {(badges.length > 0 || isBoss) && (
            <span className="detail__badges">
              {badges.map((badge) => (
                <span key={badge} className="thing__badge">
                  {badge}
                </span>
              ))}
              {isBoss && <BossMark />}
            </span>
          )}
          {facts.map((fact) => (
            <span key={fact} className="thing__fact">
              {fact}
            </span>
          ))}
        </div>
      </header>
      <div className="detail__body">
        {autoSave ? (
          <DetailFields table={actions.table} id={id} project={project} />
        ) : (
          <StudioContext value={staging.studio}>
            <DetailFields table={actions.table} id={id} project={staging.shown} />
          </StudioContext>
        )}
        <div className="detail__foot">
          <Button variant="outlined" color="error" onClick={onDelete}>
            <FontAwesomeIcon icon={faTrash} />
            {WORDS.things.delete[actions.table]}
          </Button>
        </div>
      </div>
      {!autoSave && <SaveBar count={staging.count} isSaving={staging.isSaving} onSave={staging.save} onDiscard={staging.discard} />}
    </article>
  );
}
