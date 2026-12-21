import { createElement, useEffect, useRef, type ComponentProps, type ReactNode } from "react";
import { GridCore } from "../components/GridCore.js";
import { useGridForm } from "../form/useGridForm.js";

type CoreProps<TData extends object> = ComponentProps<typeof GridCore<TData>>;

/**
 * A grid that can be edited, for tests of the engine: `GridCore` runs inside a
 * real `useGridForm`, as it does in `Grid`. `onDataChange` only observes the
 * data the form proposes; a new `data` array starts the form again from those
 * rows. `getRowId` is required, as in a form.
 */
export function EditGrid<TData extends object>({
  data,
  columns,
  getRowId,
  onDataChange,
  ...view
}: Omit<CoreProps<TData>, "getRowId"> & {
  getRowId: (row: TData, index: number) => string;
}): ReactNode {
  const form = useGridForm<TData>({ initialData: data, columns, getRowId });
  const seen = useRef(data);
  const { reset } = form;
  useEffect(() => {
    if (seen.current === data) return;
    seen.current = data;
    reset(data);
  }, [data, reset]);
  const formOnDataChange = form.gridProps.onDataChange;
  return createElement(GridCore<TData>, {
    ...view,
    ...(form.gridProps as unknown as CoreProps<TData>),
    onDataChange: (next: TData[]) => {
      formOnDataChange(next);
      onDataChange?.(next);
    },
  });
}
