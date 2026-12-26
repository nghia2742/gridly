import { useEffect, useRef, useState } from "react";
import type { FormBar } from "../form/binding.js";
import type { GridSubmitOutcome } from "../form/useGridForm.js";
import { useLabels, type GridLabels } from "../labels.js";
import { rowConflictTexts } from "../server/ServerParts.js";

function outcomeText(outcome: GridSubmitOutcome, labels: GridLabels["form"]): string {
  if (outcome.status === "partial") {
    return labels.partial(outcome.savedRowIds.length, outcome.unsavedRowIds.length);
  }
  if (outcome.status === "rejected" && outcome.errors.length === 0 && outcome.rowErrors) {
    return labels.rejectedRows;
  }
  return labels[outcome.status];
}

/** What the toolbar says about the form, and what its Save and Discard do. */
export function useFormStatus(form: FormBar | undefined) {
  const { form: labels, rows: rowLabels, draft: draftLabels, server: serverLabels } = useLabels();
  const [message, setMessage] = useState<{ text: string } | null>(null);
  /** The changes when the message appeared; null until it is on the page. */
  const messageChanges = useRef<unknown[] | null>(null);
  const changes = form?.changes;
  const addedRows = form?.addedRows;
  const deletedRows = form?.deletedRows;
  const isDirty = form?.isDirty === true;
  // A message about the last save does not describe edits made after it. It is the changes that
  // tell an edit: new `data` can come in right after a save and leaves them as they are.
  useEffect(() => {
    if (message === null) return;
    const now = [
      ...(changes ?? []).flatMap(({ rowId, columnId, next }) => [rowId, columnId, next]),
      ...(addedRows ?? []),
      ...(deletedRows ?? []),
    ];
    const before = (messageChanges.current ??= now);
    const isSame =
      before.length === now.length && now.every((item, at) => Object.is(item, before[at]));
    if (!isSame && isDirty) setMessage(null);
  }, [message, changes, addedRows, deletedRows, isDirty]);

  const restoredDraft = form?.restoredDraft ?? null;
  const dropped = restoredDraft?.dropped.length ?? 0;
  const restored =
    (restoredDraft?.cells ?? 0) +
    (restoredDraft?.addedRows ?? 0) +
    (restoredDraft?.deletedRows ?? 0);
  const notes = [
    message !== null ? message.text : restored > 0 ? draftLabels.restored : "",
    dropped > 0 ? draftLabels.dropped(dropped) : "",
  ].filter((note) => note !== "");
  const changed = changes?.length ?? 0;
  const added = addedRows?.length ?? 0;
  const deleted = deletedRows?.length ?? 0;
  const conflicts = form?.conflicts ?? 0;
  const parts = [
    changed > 0 ? labels.changedCells(changed) : "",
    added > 0 ? rowLabels.added(added) : "",
    deleted > 0 ? rowLabels.deleted(deleted) : "",
    conflicts > 0 ? serverLabels.conflicts(conflicts) : "",
    ...rowConflictTexts(form?.rowConflicts ?? [], serverLabels),
  ].filter((part) => part !== "");

  return {
    summary: [
      ...(parts.length === 0 ? [labels.noChanges] : parts),
      ...(form?.isValidating === true ? [labels.checking] : []),
      ...notes,
    ].join(" · "),
    /** Outcome of a save and restored draft: shown also when the summary is not. */
    notes: notes.join(" · "),
    changes: changed + added + deleted,
    isSaving: form?.isSubmitting === true,
    canSave: form !== undefined && !form.isSubmitting && isDirty,
    /** There is something to discard; not while it is being saved. */
    hasDraft: isDirty || restoredDraft !== null,
    save: async () => {
      if (form === undefined) return;
      setMessage(null);
      const outcome = await form.submit();
      messageChanges.current = null;
      setMessage({ text: outcomeText(outcome, labels) });
    },
    discard: () => {
      form?.reset();
      setMessage(null);
    },
  };
}
