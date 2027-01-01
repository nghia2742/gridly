"use client";

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { GridErrorList } from "../form/GridErrorList.js";
import type { GridFormBinding } from "../form/binding.js";
import {
  useFormEngine,
  type GridForm,
  type GridSubmission,
  type GridSubmitResult,
  type UseGridFormOptions,
} from "../form/useGridForm.js";
import { isEditableColumn } from "../columns/editable.js";
import { resolveColumns } from "../columns/resolveColumns.js";
import { LabelsContext, mergeLabels } from "../labels.js";
import { GridCore } from "./GridCore.js";

type CoreProps<TData> = Parameters<typeof GridCore<TData & object>>[0];

type SharedProps<TData> = Omit<
  CoreProps<TData>,
  "data" | "getRowId" | "onDataChange" | "form" | "parentProps"
> & {
  data: TData[];
  /** Required: selection, undo and a form's changes follow rows by these IDs. */
  getRowId: (row: TData, index: number) => string;
  /**
   * BCP 47 language tag, such as `"vi-VN"`, for every column without a `locale` of its own.
   * With a form you run yourself, give it to `useGridForm` instead.
   */
  locale?: string;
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
  /** Checks rows against each other; see `validateRows` of `useGridForm`. */
  validateRows?: UseGridFormOptions<TData>["validateRows"];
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
  /**
   * Show the toolbar and the error list. Default true. `toolbar={false}` leaves out the bar
   * only.
   */
  actions?: boolean;
  /**
   * A bar of your own above the grid, in place of the toolbar. Receives the form that `Grid`
   * runs. `toolbar`, when given, shows as well.
   */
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
  /** An option of your `useGridForm`. */
  validateRows?: undefined;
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
export function Grid<TData extends object>({ locale, ...given }: GridProps<TData>): ReactNode {
  const columns = useMemo(() => resolveColumns(given.columns, locale), [given.columns, locale]);
  const props = { ...given, columns } as GridProps<TData>;
  if (props.form !== undefined) {
    // `form` and `onDataChange` come together from `gridProps`.
    return <GridCore<TData> {...(props as CoreProps<TData>)} />;
  }
  if (props.columns.some((column) => isEditableColumn(column))) {
    return <FormGrid {...props} parentProps={given} />;
  }
  const {
    onSubmit,
    validateRows,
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
  void [onSubmit, validateRows, createRow, pasteOverflow, setRowId, persistDraft, warnOnLeave];
  void [actions, renderActions, form, onDataChange];
  return <GridCore<TData> {...(view as CoreProps<TData>)} />;
}

function FormGrid<TData extends object>({
  data,
  columns,
  getRowId,
  onSubmit,
  validateRows,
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
  parentProps,
  ...view
}: Omit<SharedProps<TData>, "locale"> & FormModeProps<TData> & { parentProps: object }): ReactNode {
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
    validateRows,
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
      {renderActions?.(form)}
      <GridCore<TData>
        {...(form.gridProps as unknown as CoreProps<TData>)}
        {...(view as unknown as Omit<CoreProps<TData>, "data" | "columns" | "getRowId">)}
        toolbar={view.toolbar ?? (actions && renderActions === undefined)}
        parentProps={parentProps}
      />
      {actions && renderActions === undefined ? <GridErrorList form={form} /> : null}
    </LabelsContext.Provider>
  );
}
