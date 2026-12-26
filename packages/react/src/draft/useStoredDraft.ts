import { useCallback, useEffect, useRef, useState } from "react";
import type { GridColumnDef } from "../components/types.js";
import {
  restoreDraft,
  toStoredDraft,
  type DraftSource,
  type GridRestoredDraft,
  type StoredDraft,
} from "./draftData.js";
import { DraftStore, type GridDraftOptions } from "./draftStore.js";

/** Longest time an edit stays unwritten while the page is open. */
const WRITE_DELAY = 500;

/** The form whose draft is stored. The functions read the latest state, also before it renders. */
export interface DraftOwner<TData> {
  rows: () => { base: TData[]; data: TData[] };
  source: () => DraftSource<TData>;
  view: () => {
    columns: GridColumnDef<TData>[];
    getRowId: (row: TData, index: number) => string;
  };
  /** Shows restored rows as the draft. */
  restore: (data: TData[], created: ReadonlyMap<string, TData>) => void;
}

/**
 * Keeps the draft of a form in browser storage and brings it back after a
 * reload. See `DraftStore` for what that means for private data.
 *
 * The draft is restored after the first render, not during it: the server has
 * no storage, so the first client render has to show the original rows too.
 *
 * `base` and `data` are the rendered rows; `owner` must not change.
 */
export function useStoredDraft<TData>(
  options: GridDraftOptions | undefined,
  { base, data }: { base: TData[]; data: TData[] },
  owner: DraftOwner<TData>,
) {
  const [restored, setRestored] = useState<GridRestoredDraft | null>(null);
  const latest = useRef(options);
  // Kept from the first render: another key would write these rows under the name of others.
  if (options !== undefined && latest.current !== undefined) {
    latest.current = { ...options, key: latest.current.key };
  }
  const [store] = useState(() =>
    options === undefined ? null : new DraftStore(() => latest.current!),
  );

  /** The rows that need no write: as loaded, restored or last written. Null before the load. */
  const settled = useRef<{ base: TData[]; data: TData[] } | null>(null);
  /** A stored draft that may still wait for its rows, while the table is empty. */
  const held = useRef<StoredDraft | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  /** Stores the draft now, or removes it when nothing is left to save. */
  const write = useCallback(() => {
    if (store === null) return;
    clearTimeout(timer.current);
    timer.current = undefined;
    held.current = null;
    settled.current = owner.rows();
    const source = owner.source();
    const { columns, getRowId } = owner.view();
    // Rows in another order are no change: nothing would be submitted.
    const clean =
      source.changes.length + source.deletedIds.length === 0 &&
      source.data.length === source.base.length;
    if (clean) store.remove();
    else store.write(() => toStoredDraft(source, columns, getRowId, store.version));
  }, [store, owner]);

  const flush = useCallback(() => {
    if (timer.current !== undefined) write();
  }, [write]);

  const load = useCallback(() => {
    if (store === null) return;
    settled.current = owner.rows();
    const draft = held.current;
    if (draft === null) return;
    const { base } = settled.current;
    const { columns, getRowId } = owner.view();
    if (base.length > 0) held.current = null;
    // The rows are probably still loading. The draft waits for them, unless it only adds rows.
    else if (draft.cells.length + draft.deleted.length + draft.lost.length > 0) return;
    try {
      const { data, created, report } = restoreDraft(draft, base, columns, getRowId);
      const count = report.cells + report.addedRows + report.deletedRows;
      if (count > 0) {
        owner.restore(data, created);
        settled.current = owner.rows();
      }
      if (count + report.dropped.length > 0) setRestored(report);
      // Everything in it was saved in the meantime.
      else store.remove();
    } catch {
      held.current = null;
      store.remove();
    }
  }, [store, owner]);

  useEffect(() => {
    if (store === null) return;
    const now = owner.rows();
    const last = settled.current;
    if (last === null) {
      held.current = store.read();
      load();
      return;
    }
    if (now.base === last.base && now.data === last.data) return;
    const newRows = now.base !== last.base;
    if (newRows && held.current !== null && last.base.length === 0 && now.data === now.base) {
      load();
      return;
    }
    held.current = null;
    if (newRows) setRestored(null);
    // A draft that was saved or dropped must not come back, not even after a crash.
    if (newRows || now.data === now.base) write();
    else timer.current ??= setTimeout(write, WRITE_DELAY);
  }, [base, data, store, owner, load, write]);

  useEffect(() => {
    if (store === null) return;
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [store, flush]);

  /** The draft was saved or thrown away: stores what is left and drops the report. */
  const settle = useCallback(() => {
    if (store === null) return;
    setRestored(null);
    write();
  }, [store, write]);

  /** `reset(nextData)` on an empty table can be the rows a held draft waits for. */
  const isWaiting = useCallback(() => held.current !== null, []);

  return { restored, settle, isWaiting };
}
