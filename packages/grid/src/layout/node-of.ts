import type { RowNode } from '../store/types.js';
import type { DisplayRow } from './types.js';

/** What a row holds: the store's, or what the module that added it gave. */
export function nodeOf<TData>(
  row: DisplayRow,
  stored: RowNode<TData> | undefined,
): RowNode<TData> | undefined {
  if (stored || row.data === undefined) return stored;
  return { id: row.rowId, data: row.data as TData };
}
