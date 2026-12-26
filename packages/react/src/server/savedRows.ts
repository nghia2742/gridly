import type { ServerView } from "./types.js";

/**
 * The loaded rows between a save and the reload that follows it, which can also fail. The server
 * has the saved rows by then, but the loaded ones are from before: added rows would show nowhere,
 * and deleted ones as rows that are not loaded. Added rows stay at the end until the server says
 * where they stand.
 */
export function withSavedRows(
  view: ServerView,
  /** Original rows of the form before and after the save. */
  before: ReadonlySet<string>,
  after: ReadonlySet<string>,
  /** Rows of the draft, in data order. */
  draftIds: readonly string[],
): ServerView {
  if (view.rowCount === null) return view;
  const inDraft = new Set(draftIds);
  const isGone = (id: string) => before.has(id) && !after.has(id) && !inDraft.has(id);
  const positions: number[] = [];
  const ids: string[] = [];
  let gone = 0;
  for (const [index, id] of view.ids.entries()) {
    if (isGone(id)) {
      gone += 1;
      continue;
    }
    ids.push(id);
    positions.push(view.positions[index]! - gone);
  }
  const loaded = new Set(view.ids);
  // Not the draft: a saved row can be deleted again before the reload, and then counts as one.
  const added = [...after].filter((id) => !before.has(id) && !loaded.has(id));
  if (gone + added.length === 0) return view;
  let rowCount = view.rowCount - gone;
  for (const id of added) {
    ids.push(id);
    positions.push(rowCount);
    rowCount += 1;
  }
  return { ...view, rowCount, ids, positions };
}
