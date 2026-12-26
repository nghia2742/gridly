"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { GridErrorList } from "../form/GridErrorList.js";
import type { GridFormBinding } from "../form/binding.js";
import {
  useGridForm,
  type GridForm,
  type GridSubmission,
  type GridSubmitResult,
} from "../form/useGridForm.js";
import { isEditableColumn } from "../columns/editable.js";
import { LabelsContext, mergeLabels, useLabels } from "../labels.js";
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
   * Return or resolve `{ errors }` to reject cells; throw to report a failure.
   */
  onSubmit?: (
    submission: GridSubmission<TData>,
  ) => void | GridSubmitResult | Promise<void | GridSubmitResult>;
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
  const { onSubmit, actions, renderActions, form, onDataChange, ...view } = props;
  void [onSubmit, actions, renderActions, form, onDataChange];
  return <GridCore<TData> {...(view as CoreProps<TData>)} />;
}

function FormGrid<TData extends object>({
  data,
  columns,
  getRowId,
  onSubmit,
  actions = true,
  renderActions,
  form: _form,
  onDataChange: _onDataChange,
  ...view
}: SharedProps<TData> & FormModeProps<TData>): ReactNode {
  void [_form, _onDataChange];
  const form = useGridForm<TData>({
    initialData: data,
    columns,
    getRowId,
    ...(onSubmit !== undefined ? { onSubmit } : {}),
    ...(view.labels !== undefined ? { labels: view.labels } : {}),
  });
  // A new `data` array from the consumer starts the form again from those rows.
  const seen = useRef(data);
  const { reset } = form;
  useEffect(() => {
    if (seen.current === data) return;
    seen.current = data;
    reset(data);
  }, [data, reset]);
  const labels = useMemo(() => mergeLabels(view.labels), [view.labels]);
  return (
    <LabelsContext.Provider value={labels}>
      {renderActions !== undefined ? (
        renderActions(form)
      ) : actions ? (
        <FormActions form={form} />
      ) : null}
      <GridCore<TData>
        {...(view as unknown as Omit<CoreProps<TData>, "data" | "columns" | "getRowId">)}
        {...(form.gridProps as unknown as CoreProps<TData>)}
      />
      {actions && renderActions === undefined ? <GridErrorList form={form} /> : null}
    </LabelsContext.Provider>
  );
}

function FormActions<TData>({ form }: { form: GridForm<TData> }): ReactNode {
  const labels = useLabels().form;
  const [message, setMessage] = useState<string | null>(null);
  const changed = form.changes.length;
  // A message about the last save does not describe edits made after it.
  useEffect(() => {
    if (changed > 0) setMessage(null);
  }, [changed]);
  const summary =
    (changed === 0 ? labels.noChanges : labels.changedCells(changed)) +
    (form.isValidating ? ` · ${labels.checking}` : "") +
    (message !== null ? ` · ${message}` : "");
  return (
    <div className="gridly-form-actions">
      <p role="status" className="gridly-form-summary">
        {summary}
      </p>
      <button
        type="button"
        className="gridly-form-button"
        disabled={!form.isDirty}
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
          const outcome = await form.submit();
          setMessage(labels[outcome.status]);
        }}
      >
        {form.isSubmitting ? labels.saving : labels.save}
      </button>
    </div>
  );
}
