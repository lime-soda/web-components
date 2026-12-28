/** The words the grid draws or has read out. Each module's own are under its key. */
export interface GridLabels {
  /** Shown when there are no rows. The `empty` slot replaces it. */
  noRows: string;
  /** Read out for a block of rows, given the places of its first and last. */
  rows: (first: number, last: number) => string;
  /** Shown after the last block when `maxInstances` leaves rows out. */
  notShown: (count: number) => string;
}

export const DEFAULT_LABELS: GridLabels = {
  noRows: 'No rows to show',
  rows: (first, last) => `Rows ${first} to ${last}`,
  notShown: (count) =>
    count === 1 ? '1 more row not shown' : `${count.toLocaleString()} more rows not shown`,
};
