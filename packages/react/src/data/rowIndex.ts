/**
 * IDs of the rows of one `data` array, and where each ID stands. Kept by the array, so the form
 * and the grid share it, and carried over to the array an edit makes, so that an edit of a few
 * rows does not read the IDs of all of them again.
 */

export type ReadId<TData> = (row: TData, index: number) => string;

/** IDs by position; shared by arrays that differ only in the values of rows. */
interface Ids {
  list: (string | undefined)[];
  /** Position by ID: a few, or all of them once `complete`. */
  positions: Map<string, number>;
  complete: boolean;
  /** Every ID is in `list`. */
  read: boolean;
  /** Lookups answered by searching the list instead. */
  scans: number;
  /** The last `getRowId` seen to give the same IDs. */
  checked: unknown;
}

/** IDs `idAt` remembers the position of before all of them are mapped. */
const HINTS = 2048;

/** Scans before all IDs are mapped: a map of a million costs as much as dozens of scans. */
const SCANS = 8;

/** Edits between two arrays that `changedBetween` follows; older arrays are let go. */
export const LINEAGE_LIMIT = 8;

export class RowIndex<TData> {
  constructor(
    readonly data: readonly TData[],
    private read: ReadId<TData>,
    private readonly ids: Ids,
  ) {}

  get count(): number {
    return this.data.length;
  }

  get getRowId(): ReadId<TData> {
    return this.read;
  }

  /** The same for two arrays whose rows have the same IDs in the same places. */
  get identity(): object {
    return this.ids;
  }

  rowAt(index: number): TData {
    return this.data[index]!;
  }

  idAt(index: number): string {
    let id = this.ids.list[index];
    if (id === undefined) {
      id = this.read(this.data[index]!, index);
      this.ids.list[index] = id;
      if (this.ids.positions.size < HINTS) this.remember(id, index);
    }
    return id;
  }

  /** Says that the row at `index` is likely to be asked for by its ID. */
  note(index: number): void {
    if (index >= 0 && index < this.data.length) this.remember(this.idAt(index), index);
  }

  /** -1 when no row has the ID. `hint` is a position to try first. */
  indexOf(id: string, hint?: number): number {
    if (hint !== undefined && hint >= 0 && hint < this.data.length && this.idAt(hint) === id) {
      return hint;
    }
    const known = this.ids.positions.get(id);
    if (known !== undefined && known < this.data.length && this.idAt(known) === id) return known;
    if (this.ids.complete) return -1;
    if (this.ids.scans < SCANS) {
      this.ids.scans += 1;
      return this.scan(id);
    }
    this.mapAll();
    return this.ids.positions.get(id) ?? -1;
  }

  /** Takes another `getRowId` if it gives the same IDs as far as they were read. */
  accepts(getRowId: ReadId<TData>): boolean {
    if (getRowId === this.read) return true;
    if (this.ids.checked !== getRowId) {
      const { list } = this.ids;
      for (let index = 0; index < list.length; index += 1) {
        const id = list[index];
        if (id !== undefined && getRowId(this.data[index]!, index) !== id) return false;
      }
      this.ids.checked = getRowId;
    }
    this.read = getRowId;
    return true;
  }

  private remember(id: string, index: number): void {
    // Of two rows with one ID, the first one has it.
    const known = this.ids.positions.get(id);
    if (known === undefined || index < known) this.ids.positions.set(id, index);
  }

  private scan(id: string): number {
    if (!this.ids.read) {
      for (let index = 0; index < this.data.length; index += 1) this.idAt(index);
      this.ids.read = true;
    }
    const index = this.ids.list.indexOf(id);
    if (index !== -1) this.remember(id, index);
    return index;
  }

  private mapAll(): void {
    const { positions } = this.ids;
    positions.clear();
    for (let index = 0; index < this.data.length; index += 1) {
      const id = this.idAt(index);
      if (!positions.has(id)) positions.set(id, index);
    }
    this.ids.complete = true;
  }
}

const indexes = new WeakMap<object, RowIndex<never>>();
const links = new WeakMap<object, { from: object; touched: readonly number[] }>();

function store<TData>(data: readonly TData[], getRowId: ReadId<TData>, list: Ids["list"]) {
  const ids: Ids = { list, positions: new Map(), complete: false, read: false, scans: 0, checked: getRowId };
  const index = new RowIndex(data, getRowId, ids);
  indexes.set(data, index as unknown as RowIndex<never>);
  return index;
}

/** The index of `data`. A `getRowId` that gives other IDs than before starts a new one. */
export function rowIndexOf<TData>(
  data: readonly TData[],
  getRowId: ReadId<TData>,
): RowIndex<TData> {
  const known = indexes.get(data) as unknown as RowIndex<TData> | undefined;
  if (known?.accepts(getRowId) === true) return known;
  return store(data, getRowId, new Array<string | undefined>(data.length));
}

/** The index of rows whose IDs were just read, as after rows were added or deleted. */
export function rowIndexWithIds<TData>(
  data: readonly TData[],
  getRowId: ReadId<TData>,
  ids: string[],
): RowIndex<TData> {
  return store(data, getRowId, ids);
}

/**
 * Records that `next` is `prev` with other values in the rows at `touched`. Nothing is recorded
 * when one of them got another ID; whoever asks `changedBetween` then works everything out again.
 */
export function recordEdit<TData>(
  prev: RowIndex<TData>,
  next: readonly TData[],
  touched: readonly number[],
): void {
  if (next === prev.data || next.length !== prev.count) return;
  const { getRowId } = prev;
  for (const index of touched) {
    if (getRowId(next[index]!, index) !== prev.idAt(index)) return;
  }
  const index = new RowIndex(next, getRowId, prev.identity as Ids);
  indexes.set(next, index as unknown as RowIndex<never>);
  links.set(next, { from: prev.data, touched });
  let oldest: object = next;
  for (let step = 1; step < LINEAGE_LIMIT; step += 1) {
    const link = links.get(oldest);
    if (link === undefined) return;
    oldest = link.from;
  }
  links.delete(oldest);
}

/**
 * Positions of the rows that differ between two arrays, in order, when `next` was made from
 * `prev` by recorded edits; otherwise null. Only a shortcut: compare everything on null.
 */
export function changedBetween(prev: object, next: object): number[] | null {
  if (prev === next) return [];
  const found: number[] = [];
  let edits = 0;
  for (let at = next; at !== prev; edits += 1) {
    const link = links.get(at);
    if (link === undefined) return null;
    for (const index of link.touched) found.push(index);
    at = link.from;
  }
  found.sort((a, b) => a - b);
  return edits < 2 ? found : found.filter((index, place) => index !== found[place - 1]);
}
