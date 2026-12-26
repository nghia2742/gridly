import { useCallback, useEffect, useRef, useState } from "react";
import type { GridColumnDef } from "../components/types.js";
import {
  joinDrafts,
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
  /** Shows these rows as the draft of the original rows `base`. */
  restore: (rows: { base: TData[]; data: TData[]; created: ReadonlyMap<string, TData> }) => void;
}

/**
 * Keeps the draft of a form in browser storage and brings it back after a
 * reload. See `DraftStore` for what that means for private data. It also moves
 * a draft that is not stored onto new original rows, with the same report.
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
  const [restored, showReport] = useState<GridRestoredDraft | null>(null);
  const report = useRef(restored);
  const setRestored = useCallback((next: GridRestoredDraft | null) => {
    report.current = next;
    showReport(next);
  }, []);
  const latest = useRef(options);
  if (options !== undefined) latest.current = options;
  /** The key the rows of the form belong to. The key of the options may be ahead of the rows. */
  const key = useRef(options?.key);
  const [store] = useState(() =>
    options === undefined
      ? null
      : new DraftStore(() => ({ ...latest.current!, key: key.current! })),
  );

  /** The rows that need no write: as loaded, restored or last written. Null before the load. */
  const settled = useRef<{ base: TData[]; data: TData[] } | null>(null);
  /** The part of a stored draft that still waits for its rows, while the table is empty. */
  const held = useRef<StoredDraft | null>(null);
  /** `reset` gave rows whose key may come in the same render. */
  const replaced = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  /** Stores the draft now, or removes it when nothing is left to save. */
  const write = useCallback(() => {
    if (store === null) return;
    clearTimeout(timer.current);
    timer.current = undefined;
    settled.current = owner.rows();
    const source = owner.source();
    const { columns, getRowId } = owner.view();
    // Rows in another order are no change: nothing would be submitted.
    const clean =
      source.changes.length + source.deletedIds.length === 0 &&
      source.data.length === source.base.length;
    const waiting = held.current !== null && !isEmptyDraft(held.current) ? held.current : null;
    if (waiting === null && clean) store.remove();
    else {
      store.write(() => {
        const draft = toStoredDraft(source, columns, getRowId, store.version);
        return waiting === null ? draft : joinDrafts(waiting, draft);
      });
    }
  }, [store, owner]);

  /** Writes edits that wait for the timer. */
  const flush = useCallback(() => {
    if (store === null) return;
    const now = owner.rows();
    const last = settled.current;
    if (last !== null && (now.base !== last.base || now.data !== last.data)) write();
  }, [store, owner, write]);

  /** Reads the stored draft of the current key and shows it. */
  const load = useCallback(() => {
    if (store === null) return;
    store.claim();
    settled.current = owner.rows();
    const draft = store.read();
    held.current = draft;
    if (draft === null) return;
    const { base } = settled.current;
    const { columns, getRowId } = owner.view();
    if (base.length > 0) held.current = null;
    // The rows are probably still loading. The draft waits for them, unless it only adds rows.
    else if (draft.cells.length + draft.deleted.length + draft.lost.length > 0) return;
    else held.current = { ...draft, added: [] };
    try {
      const { data, created, report } = restoreDraft(draft, base, columns, getRowId);
      const count = report.cells + report.addedRows + report.deletedRows;
      if (count > 0) {
        owner.restore({ base, data, created });
        settled.current = owner.rows();
      }
      if (count + report.dropped.length > 0) setRestored(report);
      // Everything in it was saved in the meantime.
      else store.remove();
    } catch {
      held.current = null;
      store.remove();
    }
  }, [store, owner, setRestored]);

  /** Whether rows that come in now belong to another key than those of the form. */
  const hasNewKey = useCallback(
    () => store !== null && latest.current!.key !== key.current,
    [store],
  );

  /** Leaves the old draft in storage and loads that of the new key, onto rows without a draft. */
  const switchKey = useCallback(
    (showRows: () => void) => {
      flush();
      key.current = latest.current!.key;
      settled.current = null;
      setRestored(null);
      showRows();
      load();
    },
    [flush, load, setRestored],
  );

  /**
   * Moves the draft onto new original rows, with a stored one that waited for them. What cannot
   * go along is reported, and stays in storage until the next edit.
   */
  const moveTo = useCallback(
    (base: TData[]) => {
      flush();
      const { columns, getRowId } = owner.view();
      const source = owner.source();
      const created = source.created;
      if (base.length === 0 && source.changes.length + source.deletedIds.length > 0) {
        // The table is loading again: the whole draft waits for its rows.
        const draft = toStoredDraft(source, columns, getRowId, store?.version);
        held.current = held.current === null ? draft : joinDrafts(held.current, draft);
        owner.restore({ base, data: base, created });
        setRestored(null);
      } else {
        const waiting = base.length > 0 ? held.current : null;
        const read = (draft: StoredDraft | null) =>
          restoreDraft(draft, base, columns, getRowId, source);
        let moved: ReturnType<typeof read>;
        try {
          moved = read(waiting);
        } catch {
          // The stored values cannot be read.
          moved = read(null);
        }
        if (base.length > 0) held.current = null;
        const now = moved.report;
        const count = now.cells + now.addedRows + now.deletedRows;
        owner.restore({
          base,
          // One array for both says that there is no draft, which saves comparing them.
          data: count === 0 ? base : moved.data,
          created: new Map([...created, ...moved.created]),
        });
        const before = report.current;
        const dropped = [...(before?.dropped ?? []), ...now.dropped];
        const isNews = before !== null || (waiting !== null && !isEmptyDraft(waiting));
        const savedAt = waiting === null ? (before?.savedAt ?? now.savedAt) : now.savedAt;
        const isShown = dropped.length > 0 || (isNews && count > 0);
        setRestored(isShown ? { ...now, savedAt, dropped } : null);
        // Everything in it was saved in the meantime.
        if (count + dropped.length === 0 && held.current === null) store?.remove();
      }
      settled.current = owner.rows();
    },
    [store, owner, flush, setRestored],
  );

  useEffect(() => {
    if (store === null) return;
    const last = settled.current;
    const sameRender = replaced.current && hasNewKey();
    replaced.current = false;
    if (last === null) return load();
    if (sameRender) {
      settled.current = null;
      key.current = latest.current!.key;
      return load();
    }
    const now = owner.rows();
    if (now.base === last.base && now.data === last.data) return;
    // A draft that was saved or dropped must not come back, not even after a crash.
    if (now.base !== last.base || now.data === now.base) write();
    else timer.current ??= setTimeout(write, WRITE_DELAY);
  }, [base, data, store, owner, hasNewKey, load, write]);

  useEffect(() => {
    if (store === null) return;
    store.claim();
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
      store.leave();
    };
  }, [store, flush]);

  /** The draft was saved: stores what is left and drops the report. */
  const saved = useCallback(() => {
    setRestored(null);
    if (held.current !== null && isEmptyDraft(held.current)) held.current = null;
    write();
  }, [write, setRestored]);

  /** The draft was thrown away, also one that waits; with `newRows` for other original rows. */
  const discarded = useCallback(
    (newRows: boolean) => {
      held.current = null;
      replaced.current = newRows;
      saved();
    },
    [saved],
  );

  /** `reset(nextData)` on an empty table can be the rows a stored draft waits for. */
  const isWaiting = useCallback(() => held.current !== null, []);

  /** Whether changes wait that the table cannot show yet, so an undo could not bring them back. */
  const hidesChanges = useCallback(() => held.current !== null && !isEmptyDraft(held.current), []);

  /** Whether the user is still told about changes that came back or were lost. */
  const hasReport = useCallback(() => report.current !== null, []);

  return {
    restored,
    saved,
    discarded,
    isWaiting,
    hidesChanges,
    hasReport,
    hasNewKey,
    switchKey,
    moveTo,
  };
}

function isEmptyDraft({ cells, added, deleted, lost }: StoredDraft): boolean {
  return cells.length + added.length + deleted.length + lost.length === 0;
}
