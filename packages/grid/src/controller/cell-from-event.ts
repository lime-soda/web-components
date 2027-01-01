import { getCellValue } from '../columns/resolve-columns.js';
import type { ResolvedColumn } from '../columns/types.js';
import type { GridCell } from '../components/cell.js';
import type { GridHeaderCell } from '../components/header-cell.js';
import type { EventCell } from '../modules/types.js';
import type { RowNode } from '../store/types.js';
import type { GridController } from './grid-controller.js';

/** The cell an event happened in, while it is being handled. */
export function cellFromEvent<TData>(
  event: Event,
  grid: GridController<TData>,
): EventCell<TData> | undefined {
  const element = find<GridCell>(event, grid, 'ls-grid-cell');
  if (!element?.row) return undefined;

  const row = element.row.displayRow;
  const node = element.row.node as RowNode<TData> | undefined;
  const column = element.column as ResolvedColumn<TData>;
  const value = node && getCellValue(column, node);
  return { row, node, column, value, element };
}

/** The column of the cell or the heading it happened in. */
export function columnFromEvent<TData>(
  event: Event,
  grid: GridController<TData>,
): ResolvedColumn<TData> | undefined {
  const element =
    find<GridCell>(event, grid, 'ls-grid-cell') ??
    find<GridHeaderCell>(event, grid, 'ls-grid-header-cell');
  return element?.column as ResolvedColumn<TData> | undefined;
}

/**
 * The element of this name that an event went through, and that is this grid's own.
 *
 * By its name, so that the controller does without the elements. A cell may hold
 * another grid, whose cells are not this one's.
 */
function find<T extends GridCell | GridHeaderCell>(
  event: Event,
  grid: object,
  name: string,
): T | undefined {
  return event
    .composedPath()
    .find(
      (target): target is T =>
        (target as Partial<Element>).localName === name && (target as T).grid === grid,
    );
}
