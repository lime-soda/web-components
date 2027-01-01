import {
  type ReadableSignal,
  type WritableSignal,
  computed,
  signal,
  Version,
} from '../reactive/index.js';
import { isRecord } from './is-record.js';
import type { GridStore, RowNode, RowTransaction, TransactionResult } from './types.js';

export interface RowStoreOptions<TData> {
  getRowId: (data: TData) => string;
}

type Listener = (result: TransactionResult) => void;

/** What has changed so far, for a {@link TransactionResult} in the making. */
interface Changes extends TransactionResult {
  readonly added: string[];
  readonly updated: string[];
  readonly removed: string[];
  structural: boolean;
  readonly fieldsChanged: Set<string>;
}

const noChanges = (): Changes => ({
  added: [],
  updated: [],
  removed: [],
  structural: false,
  fieldsChanged: new Set(),
});

/**
 * Holds every row client-side and applies changes transactionally.
 *
 * The store's job is to make one distinction cheap and explicit: *structural*
 * change (rows added, removed or reordered) versus *value* change (a price
 * ticked). Only the first invalidates {@link structuralVersion}, and therefore
 * only the first causes the projection and layout computeds downstream to re-run.
 * A tick writes a row signal, the bound cells re-render, and nothing else moves.
 */
export class RowStore<TData = unknown> implements GridStore<TData> {
  private readonly nodes = new Map<string, RowNode<TData>>();
  private readonly signals = new Map<string, WritableSignal<RowNode<TData> | undefined>>();
  private readonly listeners = new Set<Listener>();
  private getRowId: (data: TData) => string;

  /** Invalidated only by structural change. Read by the projection pipeline. */
  readonly structuralVersion = new Version();

  /**
   * Rows in insertion order. Rebuilt only when {@link structuralVersion} changes,
   * so its identity is stable across value updates. A row's data here can therefore
   * be older than what {@link getRow} gives.
   */
  readonly rows: ReadableSignal<readonly RowNode<TData>[]>;

  /** What listeners are to be told, once for all the changes made together. */
  private pending: Changes | undefined;

  /** Whether any rows have been given, an empty list included. */
  loaded = false;

  constructor(options: RowStoreOptions<TData>) {
    this.getRowId = options.getRowId;
    this.rows = computed(() => {
      this.structuralVersion.get();
      return [...this.nodes.values()];
    });
  }

  /**
   * Takes another function for the ids of rows, which has to agree with the last.
   *
   * It is usually the same one written out again. The first row is asked about, so
   * that one which is not is refused before it makes two rows of each.
   */
  setRowId(getRowId: (data: TData) => string): void {
    const [first] = this.nodes.values();
    if (first && getRowId(first.data) !== first.id) {
      throw new Error(
        `The getRowId of a grid cannot change while it has rows. The row "${first.id}" would become "${getRowId(first.data)}".`,
      );
    }
    this.getRowId = getRowId;
  }

  getRow(id: string): TData | undefined {
    return this.nodes.get(id)?.data;
  }

  getRowNode(id: string): RowNode<TData> | undefined {
    return this.nodes.get(id);
  }

  has(id: string): boolean {
    return this.nodes.has(id);
  }

  get size(): number {
    return this.nodes.size;
  }

  /**
   * The signal backing one row. Created on demand so a renderer can bind to a row
   * that has not arrived yet, and shared by id so every copy of a repeated
   * ancestor row reads the same source.
   */
  rowSignal(id: string): ReadableSignal<RowNode<TData> | undefined> {
    return this.writableRowSignal(id);
  }

  private writableRowSignal(id: string): WritableSignal<RowNode<TData> | undefined> {
    let existing = this.signals.get(id);
    if (!existing) {
      existing = signal<RowNode<TData> | undefined>(this.nodes.get(id));
      this.signals.set(id, existing);
    }
    return existing;
  }

  applyTransaction(transaction: RowTransaction<TData>): TransactionResult {
    const changes = noChanges();

    for (const id of transaction.remove ?? []) {
      if (this.nodes.delete(id)) this.forget(id, changes);
    }

    for (const data of transaction.add ?? []) {
      const id = this.getRowId(data);
      this.put(id, data, this.nodes.get(id), changes);
    }

    for (const data of transaction.update ?? []) {
      const id = this.getRowId(data);
      const before = this.nodes.get(id);
      // Unknown ids are ignored rather than upserted: a stale tick for a row that
      // has been removed must not resurrect it.
      if (before) this.put(id, data, before, changes);
    }

    if (changes.added.length > 0) this.loaded = true;
    changes.structural = changes.added.length > 0 || changes.removed.length > 0;
    return this.commit(changes);
  }

  /** Replaces the entire row set, reporting the difference against what was there. */
  setRowData(data: readonly TData[]): TransactionResult {
    const changes = noChanges();
    const previous = new Map(this.nodes);
    const nextIds = new Set(data.map((row) => this.getRowId(row)));

    for (const id of previous.keys()) if (!nextIds.has(id)) this.forget(id, changes);

    // Rebuilt rather than patched so insertion order matches `data` exactly.
    this.nodes.clear();
    for (const row of data) {
      const id = this.getRowId(row);
      this.put(id, row, previous.get(id), changes);
    }

    this.loaded = true;
    // A wholesale replace can reorder rows even when membership is unchanged, so
    // it always counts as structural.
    changes.structural = true;
    return this.commit(changes);
  }

  private put(id: string, data: TData, before: RowNode<TData> | undefined, changes: Changes): void {
    const node: RowNode<TData> = { id, data };
    this.nodes.set(id, node);
    this.writableRowSignal(id).set(node);
    if (!before) {
      changes.added.push(id);
      return;
    }
    changes.updated.push(id);
    for (const field of changedFields(before.data, data)) changes.fieldsChanged.add(field);
  }

  private forget(id: string, changes: Changes): void {
    changes.removed.push(id);
    this.signals.get(id)?.set(undefined);
  }

  private commit(changes: Changes): TransactionResult {
    if (changes.structural) this.structuralVersion.bump();
    this.enqueue(changes);
    return changes;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Delivers any pending notification now. Mainly an escape hatch for tests. */
  flushSync(): void {
    this.deliver();
  }

  private enqueue(changes: Changes): void {
    if (this.listeners.size === 0) return;

    if (!this.pending) {
      this.pending = noChanges();
      queueMicrotask(() => this.deliver());
    }

    const { pending } = this;
    // One at a time: there can be more rows than a call can be given arguments.
    for (const id of changes.added) pending.added.push(id);
    for (const id of changes.updated) pending.updated.push(id);
    for (const id of changes.removed) pending.removed.push(id);
    for (const field of changes.fieldsChanged) pending.fieldsChanged.add(field);
    pending.structural ||= changes.structural;
  }

  private deliver(): void {
    const { pending } = this;
    if (!pending) return;
    this.pending = undefined;

    // Copied: a listener that unsubscribes while being called would otherwise
    // shift the set under the iteration and skip its neighbour.
    for (const listener of [...this.listeners]) listener(pending);
  }
}

/**
 * Shallow key diff between two data objects. Sort and filter stages use the result
 * to decide whether a tick touched anything they care about — a price change
 * re-runs the sort only when price is an active sort key.
 */
function changedFields(before: unknown, after: unknown): readonly string[] {
  if (before === after) return [];
  if (!isRecord(before) || !isRecord(after)) return ['*'];

  const changed: string[] = [];
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (!Object.is(before[key], after[key])) changed.push(key);
  }
  return changed;
}
