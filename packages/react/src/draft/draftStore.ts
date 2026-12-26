import { parseDraft, type StoredDraft } from "./draftData.js";

/** Where drafts are kept: `localStorage`, `sessionStorage` or your own with the same three functions. */
export type GridDraftStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** How a form keeps its draft across a page reload. */
export interface GridDraftOptions {
  /**
   * Names the draft; stored under `gridly-draft:<key>`. Use one key per table
   * and per user of the browser. Another key is used from the next new rows on
   * (`data` of `Grid`, or `reset(nextData)`), so give both in the same render.
   */
  key: string;
  /** Default `localStorage`. */
  storage?: GridDraftStorage | undefined;
  /** Change it when the rows or columns change shape: drafts of another version are thrown away. */
  version?: string | number | undefined;
  /**
   * Called when the draft could not be written, for example because the storage
   * is full: a reload would then lose edits. Without it the first error is logged.
   */
  onError?: ((error: unknown) => void) | undefined;
}

/** The form that last took over each stored draft, by its name. */
const owners = new WeakMap<GridDraftStorage, Map<string, DraftStore>>();

/**
 * The stored draft of one form. Storage can be missing, full or forbidden, so
 * nothing here throws.
 *
 * SECURITY: a draft is plain text in the user's browser. Every script of the
 * site and everybody who uses the browser profile can read it, and it stays
 * until the draft is saved or discarded. Do not turn it on for tables with
 * secrets, and clear it when the user signs out.
 */
export class DraftStore {
  private logged = false;
  private mounted = false;

  /** `options` is read on every call, so that `onError` is the latest one. */
  constructor(private readonly options: () => GridDraftOptions) {}

  get version() {
    return this.options().version;
  }

  /** The form is on the page and works with this draft from now on. */
  claim(): void {
    this.mounted = true;
    try {
      const { storage, name } = this;
      const names = owners.get(storage) ?? new Map<string, DraftStore>();
      owners.set(storage, names.set(name, this));
    } catch {
      // Without storage there is nothing to own.
    }
  }

  /** The form left the page. A submit of it may still end, and then store what is left. */
  leave(): void {
    this.mounted = false;
  }

  read(): StoredDraft | null {
    try {
      const text = this.storage.getItem(this.name);
      if (text === null) return null;
      const draft = parseDraft(text, this.version);
      // It would never be readable again, and the name is only ever Gridly's.
      if (draft === null) this.remove();
      return draft;
    } catch {
      return null;
    }
  }

  /**
   * Replaces the stored draft. Tabs do not share a draft: with the same table
   * open twice, the one that writes last wins.
   */
  write(draft: () => StoredDraft): void {
    if (this.isTakenOver()) return;
    try {
      this.storage.setItem(this.name, JSON.stringify(draft()));
    } catch (error) {
      const { onError } = this.options();
      if (onError !== undefined) onError(error);
      else if (!this.logged) console.error("Gridly: the draft could not be stored.", error);
      this.logged = true;
    }
  }

  remove(): void {
    if (this.isTakenOver()) return;
    try {
      this.storage.removeItem(this.name);
    } catch {
      // Without storage there is nothing to remove.
    }
  }

  /** A form that left the page must not touch the draft of the form that came after it. */
  private isTakenOver(): boolean {
    if (this.mounted) return false;
    try {
      const owner = owners.get(this.storage)?.get(this.name);
      return owner !== undefined && owner !== this;
    } catch {
      return false;
    }
  }

  private get storage(): GridDraftStorage {
    // Reading `localStorage` alone can throw, when the browser blocks it.
    return this.options().storage ?? window.localStorage;
  }

  private get name() {
    return `gridly-draft:${this.options().key}`;
  }
}
