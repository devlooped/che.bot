import { useEffect, useRef, useState } from "react";
import type { MyRun } from "../api.ts";
import { useSession } from "../auth/context.tsx";
import { ConfirmSheet } from "../components/ConfirmSheet.tsx";
import { ShareLink } from "../components/ShareLink.tsx";
import { t } from "../i18n/index.ts";
import { Link } from "../router/index.tsx";
import { runPath } from "../routes.tsx";
import { errorText } from "../view/errors.ts";

/**
 * A question of the list: its link, status and price (and its cost, for an admin); a deleted one,
 * marked so, with its restore button in the place of its share link and delete button.
 */
function Row({
  run,
  onDelete,
  onRestore,
}: {
  run: MyRun;
  onDelete: (opener: HTMLButtonElement) => void;
  onRestore: () => void;
}) {
  const questionId = `q-${run.id}`;
  return (
    <li
      className={run.deletedAt === null ? "my-run" : "my-run my-run-deleted"}
      data-testid="my-run"
    >
      <Link to={runPath(run.id, run.link)} id={questionId} className="my-run-question">
        {run.question}
      </Link>
      <p className="my-run-meta">
        <span className={`my-run-status status-${run.status}`}>{t.myRuns.status[run.status]}</span>
        {run.deletedAt !== null && (
          <span className="my-run-status status-deleted">{t.myRuns.deleted}</span>
        )}
        <span>{t.myRuns.asked(t.date(run.createdAt))}</span>
        {run.amount !== null && <span>{t.myRuns.price(t.money(run.amount, "ARS"))}</span>}
        {run.costUsd != null && <span>{t.myRuns.cost(t.spend.usd(run.costUsd))}</span>}
      </p>
      <div className="my-run-actions">
        {run.deletedAt === null ? (
          <>
            <ShareLink
              url={new URL(runPath(run.id, run.link), window.location.origin).href}
              describedBy={questionId}
            />
            <button
              type="button"
              className="button button-text"
              aria-describedby={questionId}
              onClick={(e) => onDelete(e.currentTarget)}
            >
              {t.myRuns.remove}
            </button>
          </>
        ) : (
          <button
            type="button"
            className="button button-text"
            aria-describedby={questionId}
            onClick={onRestore}
          >
            {t.myRuns.restore}
          </button>
        )}
      </div>
    </li>
  );
}

/**
 * "Mis preguntas" (step 33): the user's questions, each with its link, and deleting one; the
 * "Borradas" chip, off at first, adds the deleted ones to the list, each to restore in one click.
 */
export function MyRunsPage() {
  const { ready, user, api, signIn } = useSession();
  const [runs, setRuns] = useState<MyRun[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<MyRun | null>(null);
  const [busy, setBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const [showDeleted, setShowDeleted] = useState(false);
  const opener = useRef<HTMLButtonElement | null>(null);
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!ready || !user) return;
    let live = true;
    setRuns(null);
    api
      .myRuns()
      .then((r) => live && setRuns(r))
      .catch((e: unknown) => live && setError(errorText(e)));
    return () => {
      live = false;
    };
  }, [api, ready, user]);

  /** Marks a run of the list deleted or not, as the API just did. */
  const mark = (id: string, deletedAt: string | null) =>
    setRuns((list) => list?.map((r) => (r.id === id ? { ...r, deletedAt } : r)) ?? null);

  async function remove(run: MyRun) {
    setBusy(true);
    setDeleteError(null);
    try {
      await api.remove(run.id);
      mark(run.id, new Date().toISOString());
      opener.current = null;
      setDeleting(null);
      setSaid(showDeleted ? t.myRuns.removedShown : t.myRuns.removed);
      // The row left the list or lost its delete button: the focus goes back to the top of the list.
      title.current?.focus();
    } catch (e) {
      setDeleteError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  async function restore(run: MyRun) {
    setRestoreError(null);
    try {
      await api.restore(run.id);
      mark(run.id, null);
      setSaid(t.myRuns.restored);
      title.current?.focus();
    } catch (e) {
      setRestoreError(errorText(e));
    }
  }

  const all = runs ?? [];
  const shown = showDeleted ? all : all.filter((r) => r.deletedAt === null);
  const row = (run: MyRun) => (
    <Row
      key={run.id}
      run={run}
      onDelete={(button) => {
        opener.current = button;
        setDeleteError(null);
        setDeleting(run);
      }}
      onRestore={() => restore(run)}
    />
  );

  return (
    <main className="page page-narrow my-runs">
      <h1 className="page-title" ref={title} tabIndex={-1}>
        {t.myRuns.title}
      </h1>
      <p className="sr-only" role="status">
        {said}
      </p>
      {!ready ? (
        <p className="muted">{t.common.loading}</p>
      ) : !user ? (
        <section className="signin-card">
          <p>{t.myRuns.signIn}</p>
          <button type="button" className="button button-primary" onClick={() => signIn()}>
            {t.nav.signIn}
          </button>
        </section>
      ) : error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : runs === null ? (
        <p className="muted">{t.common.loading}</p>
      ) : (
        <>
          {restoreError && (
            <p className="error" role="alert">
              {restoreError}
            </p>
          )}
          {all.length > 0 && (
            <>
              <p className="muted my-runs-lede">{t.myRuns.lede}</p>
              <div className="my-runs-filters">
                <button
                  type="button"
                  className="filter-chip"
                  aria-pressed={showDeleted}
                  onClick={() => setShowDeleted((on) => !on)}
                >
                  {t.myRuns.showDeleted}
                </button>
                {showDeleted && <p className="muted">{t.myRuns.deletedLede}</p>}
              </div>
            </>
          )}
          {shown.length === 0 ? (
            <section className="empty">
              <p>{all.length === 0 ? t.myRuns.empty : t.myRuns.allDeleted}</p>
              <Link to="/new" className="button button-primary">
                {t.myRuns.askFirst}
              </Link>
            </section>
          ) : (
            <ul className="my-run-list">{shown.map(row)}</ul>
          )}
        </>
      )}
      {deleting && (
        <ConfirmSheet
          key={deleting.id}
          title={t.myRuns.confirmTitle}
          question={deleting.question}
          body={t.myRuns.confirmBody}
          confirm={t.myRuns.confirm}
          confirming={t.myRuns.removing}
          danger
          busy={busy}
          error={deleteError}
          onConfirm={() => remove(deleting)}
          onClose={() => {
            setDeleting(null);
            opener.current?.focus();
          }}
        />
      )}
    </main>
  );
}
