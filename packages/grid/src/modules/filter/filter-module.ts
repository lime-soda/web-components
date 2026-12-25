import type { DisplayRow } from '../../layout/types.js';
import type { ProjectionStage } from '../../projection/types.js';
import type { RowNode } from '../../store/types.js';
import type { GridModule, ModuleContext } from '../types.js';

/** Whether a row should be shown. */
export type RowFilter<TData = unknown> = (row: TData) => boolean;

/**
 * Row filtering, by a test the application supplies.
 *
 * The grid has no filter controls and no filter language of its own. What a desk
 * filters on, and what it looks like, belongs to the application; the grid only
 * needs to know which rows to keep.
 *
 * Runs on the flat row list before any tree flattening, so it needs no notion of
 * hierarchy. When the tree module is installed it restores the ancestors of
 * surviving rows, which is what keeps a deep match reachable rather than orphaned.
 */
export class FilterModule<TData = unknown> implements GridModule<TData> {
  readonly id = 'filter';
  readonly optionKey = 'filter';

  private context?: ModuleContext<TData>;
  private filter: RowFilter<TData> | null = null;

  init(context: ModuleContext<TData>): void {
    this.context = context;
    context.addStage(this.createStage());
  }

  configure(filter: RowFilter<TData> | null | undefined): void {
    this.setFilter(filter ?? null);
  }

  private createStage(): ProjectionStage<TData> {
    // The test can read any field, so any change to a row can change its answer.
    const dependencies = () => (this.filter === null ? undefined : ('*' as const));

    return {
      id: 'filter',
      phase: 'filter',
      get dependsOn(): '*' | undefined {
        return dependencies();
      },
      run: (rows, ctx) => this.provideRowFilter(rows, ctx.store.getRowNode.bind(ctx.store)),
    };
  }

  getFilter(): RowFilter<TData> | null {
    return this.filter;
  }

  setFilter(filter: RowFilter<TData> | null): void {
    if (filter === this.filter) return;
    this.filter = filter;
    this.context?.invalidate();
    this.context?.dispatch('ls-grid-filter-changed', { active: filter !== null });
  }

  apiExtension(): Record<string, unknown> {
    return {
      getFilter: () => this.getFilter(),
      setFilter: (filter: RowFilter<TData> | null) => this.setFilter(filter),
    };
  }

  /**
   * Applies the filter to any list of rows.
   *
   * Declared for modules that need the filtered set outside the projection —
   * export, which wants the rows a filter kept but not the grouping the
   * projection applies afterwards. The stage uses the same code, so the two
   * cannot disagree about what the filter admits.
   */
  provideRowFilter(
    rows: readonly DisplayRow[],
    getNode: (id: string) => RowNode<TData> | undefined,
  ): readonly DisplayRow[] {
    const filter = this.filter;
    if (filter === null) return rows;

    return rows.filter((row) => {
      const node = getNode(row.rowId);
      return node !== undefined && filter(node.data);
    });
  }
}
