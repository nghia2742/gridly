"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { GridErrorList } from "../form/GridErrorList.js";
import type { GridFormBinding } from "../form/binding.js";
import {
  useFormEngine,
  type GridForm,
  type GridSubmission,
  type GridSubmitOutcome,
  type GridSubmitResult,
  type UseGridFormOptions,
} from "../form/useGridForm.js";
import { isEditableColumn } from "../columns/editable.js";
import { LabelsContext, mergeLabels, useLabels, type GridLabels } from "../labels.js";
import { rowConflictTexts } from "../server/ServerParts.js";
import { GridCore } from "./GridCore.js";

type CoreProps<TData> = Parameters<typeof GridCore<TData & object>>[0];

type SharedProps<TData> = Omit<CoreProps<TData>, "data" | "getRowId" | "onDataChange" | "form"> & {
  data: TData[];
  /** Required: selection, undo and a form's changes follow rows by these IDs. */
  getRowId: (row: TData, index: number) => string;
};

/** Props of the default form: every column kind of the table is edited in one draft. */
interface FormModeProps<TData> {
  /**
   * Called when the user saves, with every change, once no cell has an error.
   * Return or resolve `{ errors }` to reject cells or rows, with `saved` when
   * the other rows were saved anyway, or `{ ids }` with the real IDs of added
   * rows; throw to report a failure.
   */
  onSubmit?: (
    submission: GridSubmission<TData>,
  ) => void | GridSubmitResult | Promise<void | GridSubmitResult>;
  /** Makes a new row, with an ID no other row has. Turns on adding rows and the row menu. */
  createRow?: UseGridFormOptions<TData>["createRow"];
  /** What a paste does past the last row: `"clip"` (default) or `"addRows"`. */
  pasteOverflow?: UseGridFormOptions<TData>["pasteOverflow"];
  /** Returns the row with another ID. Only needed when the ID is not simply one field. */
  setRowId?: UseGridFormOptions<TData>["setRowId"];
  /** Keeps the draft in browser storage, as plain text, so that it survives a reload. */
  persistDraft?: UseGridFormOptions<TData>["persistDraft"];
  /** Lets the browser ask before the page is left with unsaved changes. Default false. */
  warnOnLeave?: UseGridFormOptions<TData>["warnOnLeave"];
  /** Show the bar with the changed-cell count, Discard, Save and the error list. Default true. */
  actions?: boolean;
  /** Replaces the default bar. Receives the form that `Grid` runs. */
  renderActions?: (form: GridForm<TData>) => ReactNode;
  form?: undefined;
  onDataChange?: undefined;
}

/** Props that `useGridForm` returns in `gridProps`, for a form you run yourself. */
interface ExternalFormProps<TData> {
  /** From `form.gridProps`: spread them and `Grid` follows your `useGridForm`. */
  form: GridFormBinding;
  onDataChange: (nextData: TData[]) => void;
  onSubmit?: undefined;
  /** Rows are added by your `useGridForm`: pass it these three. */
  createRow?: undefined;
  pasteOverflow?: undefined;
  setRowId?: undefined;
  /** Also options of your `useGridForm`. */
  persistDraft?: undefined;
  warnOnLeave?: undefined;
  actions?: undefined;
  renderActions?: undefined;
}

export type GridProps<TData> = SharedProps<TData> &
  (FormModeProps<TData> | ExternalFormProps<TData>);

/**
 * The grid. With at least one `editable` column it is a form: edits are kept
 * as a draft, invalid values stay in their cells as errors, and `onSubmit`
 * receives every change at once. With no editable column it is a read-only
 * table. Pass `useGridForm`'s `gridProps` to run the form yourself.
 */
export function Grid<TData extends object>(props: GridProps<TData>): ReactNode {
  if (props.form !== undefined) {
    // `form` and `onDataChange` come together from `gridProps`.
    return <GridCore<TData> {...(props as CoreProps<TData>)} />;
  }
  if (props.columns.some((column) => isEditableColumn(column))) {
    return <FormGrid {...props} />;
  }
  const {
    onSubmit,
    createRow,
    pasteOverflow,
    setRowId,
    persistDraft,
    warnOnLeave,
    actions,
    renderActions,
    form,
    onDataChange,
    ...view
  } = props;
  void [onSubmit, createRow, pasteOverflow, setRowId, persistDraft, warnOnLeave];
  void [actions, renderActions, form, onDataChange];
  return <GridCore<TData> {...(view as CoreProps<TData>)} />;
}

function FormGrid<TData extends object>({
  data,
  columns,
  getRowId,
  onSubmit,
  createRow,
  pasteOverflow,
  setRowId,
  persistDraft,
  warnOnLeave,
  server,
  actions = true,
  renderActions,
  form: _form,
  onDataChange: _onDataChange,
  ...view
}: SharedProps<TData> & FormModeProps<TData>): ReactNode {
  void [_form, _onDataChange];
  const { form, takeRows } = useFormEngine<TData>({
    initialData: data,
    columns,
    getRowId,
    createRow,
    pasteOverflow,
    setRowId,
    persistDraft,
    warnOnLeave,
    server,
    ...(onSubmit !== undefined ? { onSubmit } : {}),
    ...(view.labels !== undefined ? { labels: view.labels } : {}),
  });
  // A new `data` array from the consumer: the form starts again from it, or keeps its draft.
  const seen = useRef(data);
  useEffect(() => {
    if (seen.current === data) return;
    seen.current = data;
    // Rows from a server go into the form as they load, and keep its draft.
    if (server === undefined) takeRows(data);
  }, [data, takeRows, server]);
  const labels = useMemo(() => mergeLabels(view.labels), [view.labels]);
  return (
    <LabelsContext.Provider value={labels}>
      {renderActions !== undefined ? (
        renderActions(form)
      ) : actions ? (
        <FormActions form={form} />
      ) : null}
      <GridCore<TData>
        {...(form.gridProps as unknown as CoreProps<TData>)}
        {...(view as unknown as Omit<CoreProps<TData>, "data" | "columns" | "getRowId">)}
      />
      {actions && renderActions === undefined ? <GridErrorList form={form} /> : null}
    </LabelsContext.Provider>
  );
}

function FormActions<TData>({ form }: { form: GridForm<TData> }): ReactNode {
  const { form: labels, rows: rowLabels, draft: draftLabels, server: serverLabels } = useLabels();
  const [message, setMessage] = useState<{ text: string } | null>(null);
  /** The changes when the message appeared; null until it is on the page. */
  const messageChanges = useRef<unknown[] | null>(null);
  const say = (text: string) => {
    messageChanges.current = null;
    setMessage({ text });
  };
  const changed = form.changes.length;
  const added = form.addedRows.length;
  const deleted = form.deletedRows.length;
  // A message about the last save does not describe edits made after it. It is the changes that
  // tell an edit: new `data` can come in right after a save and leaves them as they are.
  const { changes, addedRows, deletedRows, isDirty, restoredDraft } = form;
  useEffect(() => {
    if (message === null) return;
    const now = [
      ...changes.flatMap(({ rowId, columnId, next }) => [rowId, columnId, next]),
      ...addedRows,
      ...deletedRows,
    ];
    const before = (messageChanges.current ??= now);
    const isSame =
      before.length === now.length && now.every((item, at) => Object.is(item, before[at]));
    if (!isSame && isDirty) setMessage(null);
  }, [message, changes, addedRows, deletedRows, isDirty]);
  const dropped = restoredDraft?.dropped.length ?? 0;
  const restored =
    (restoredDraft?.cells ?? 0) +
    (restoredDraft?.addedRows ?? 0) +
    (restoredDraft?.deletedRows ?? 0);
  const notes = [
    message !== null ? message.text : restored > 0 ? draftLabels.restored : "",
    dropped > 0 ? draftLabels.dropped(dropped) : "",
  ].filter((note) => note !== "");
  const parts = [
    changed > 0 ? labels.changedCells(changed) : "",
    added > 0 ? rowLabels.added(added) : "",
    deleted > 0 ? rowLabels.deleted(deleted) : "",
    form.conflicts.length > 0 ? serverLabels.conflicts(form.conflicts.length) : "",
    ...rowConflictTexts(form.rowConflicts, serverLabels),
  ].filter((part) => part !== "");
  const summary = [
    ...(parts.length === 0 ? [labels.noChanges] : parts),
    ...(form.isValidating ? [labels.checking] : []),
    ...notes,
  ].join(" · ");
  return (
    <div className="gridly-form-actions">
      <p role="status" className="gridly-form-summary">
        {summary}
      </p>
      <button
        type="button"
        className="gridly-form-button"
        disabled={form.isSubmitting || (!form.isDirty && restoredDraft === null)}
        onClick={() => {
          form.reset();
          setMessage(null);
        }}
      >
        {labels.discard}
      </button>
      <button
        type="button"
        className="gridly-form-button gridly-form-button-primary"
        disabled={form.isSubmitting}
        onClick={async () => {
          setMessage(null);
          say(outcomeText(await form.submit(), labels));
        }}
      >
        {form.isSubmitting ? labels.saving : labels.save}
      </button>
    </div>
  );
}

function outcomeText(outcome: GridSubmitOutcome, labels: GridLabels["form"]): string {
  if (outcome.status === "partial") {
    return labels.partial(outcome.savedRowIds.length, outcome.unsavedRowIds.length);
  }
  if (outcome.status === "rejected" && outcome.errors.length === 0 && outcome.rowErrors) {
    return labels.rejectedRows;
  }
  return labels[outcome.status];
}
