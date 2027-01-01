import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { getCellValue, resolveColumns } from '../../columns/resolve-columns.js';
import type { ColumnDef, ResolvedColumn } from '../../columns/types.js';
import { GridPipeline } from '../../pipeline/grid-pipeline.js';
import type { RowNode } from '../../store/types.js';
import { ModuleRegistry } from '../module-registry.js';
import type { CellContext } from '../types.js';
import { CellFlashModule, type CellFlashModuleOptions } from './cell-flash-module.js';
import './index.js';
import { withOptions } from '../../testing/with-options.js';

interface Quote {
  id: string;
  price: number;
  label?: string;
}

const columns: ColumnDef<Quote>[] = [{ field: 'price' }, { field: 'label' }];

const setup = (options: CellFlashModuleOptions = {}, defs = columns) => {
  const pipeline = new GridPipeline<Quote>({ getRowId: (d) => d.id });
  const flash = withOptions(new CellFlashModule<Quote>(), options);
  const registry = new ModuleRegistry<Quote>({
    pipeline,
    getColumns: () => resolveColumns<Quote>(defs),
    dispatch: () => {},
  });
  registry.register(flash);
  registry.start();
  return { flash, resolved: resolveColumns<Quote>(defs) };
};

/** A cell on the page, which keeps the colour it last flashed. */
const cellElement = () => {
  const cell = {
    flashed: null as string | null,
    animate: (frames: Keyframe[]) => {
      cell.flashed = (frames[0] as { backgroundColor: string }).backgroundColor;
      return { cancel() {}, set onfinish(_: unknown) {}, set oncancel(_: unknown) {} };
    },
  };
  return cell as unknown as HTMLElement & typeof cell;
};

/** Draws a value in a cell, and gives the colour it flashed, if it did. */
const draw = (
  flash: CellFlashModule<Quote>,
  column: ResolvedColumn<Quote>,
  cell: ReturnType<typeof cellElement>,
  data: Quote,
) => {
  const node: RowNode<Quote> = { id: data.id, data };
  const ctx: CellContext<Quote> = {
    row: { id: data.id, rowId: data.id },
    node,
    column,
    value: getCellValue(column, node),
  };
  cell.flashed = null;
  flash.cellDecorator(ctx)?.onRendered?.(cell);
  return cell.flashed;
};

// Each token answers with its own name, so the colour says which one was read.
// Asserting the direction rather than a palette: the colours are the design
// system's and change without this being wrong.
beforeEach(() => {
  vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: (name: string) => name }));
});
afterEach(() => void vi.unstubAllGlobals());

describe('CellFlashModule', () => {
  it('does not flash a cell that has just been drawn', () => {
    const { flash, resolved } = setup();

    expect(draw(flash, resolved[0]!, cellElement(), { id: 'a', price: 100 })).toBeNull();
  });

  it('does not flash when the value is unchanged', () => {
    const { flash, resolved } = setup();
    const cell = cellElement();
    draw(flash, resolved[0]!, cell, { id: 'a', price: 100 });

    expect(draw(flash, resolved[0]!, cell, { id: 'a', price: 100 })).toBeNull();
  });

  it('does not flash for a change made while the cell was scrolled away', () => {
    const { flash, resolved } = setup();
    draw(flash, resolved[0]!, cellElement(), { id: 'a', price: 100 });

    // The same row and column, drawn afresh.
    expect(draw(flash, resolved[0]!, cellElement(), { id: 'a', price: 101 })).toBeNull();
  });

  it('flashes every copy of a row that is drawn more than once', () => {
    const { flash, resolved } = setup();
    const copies = [cellElement(), cellElement()];
    for (const cell of copies) draw(flash, resolved[0]!, cell, { id: 'a', price: 100 });

    const flashed = copies.map((cell) => draw(flash, resolved[0]!, cell, { id: 'a', price: 101 }));

    expect(flashed).toEqual(['--grid-flash-up', '--grid-flash-up']);
  });

  it('respects enableCellFlash: false, for a renderer that animates itself', () => {
    const { flash, resolved } = setup({}, [{ field: 'price', enableCellFlash: false }]);
    const cell = cellElement();
    draw(flash, resolved[0]!, cell, { id: 'a', price: 100 });

    expect(draw(flash, resolved[0]!, cell, { id: 'a', price: 101 })).toBeNull();
  });

  it('flashes on the resolved value, so a getter that rounds a move away produces none', () => {
    const { flash } = setup();
    const rounded = resolveColumns<Quote>([
      { colId: 'rounded', valueGetter: ({ data }) => Math.round(data.price) },
    ])[0]!;
    const cell = cellElement();
    draw(flash, rounded, cell, { id: 'a', price: 100.1 });

    expect(draw(flash, rounded, cell, { id: 'a', price: 100.2 })).toBeNull();
  });

  describe('direction', () => {
    const directionFor = (from: number, to: number, options: CellFlashModuleOptions = {}) => {
      const { flash, resolved } = setup(options);
      const cell = cellElement();
      draw(flash, resolved[0]!, cell, { id: 'a', price: from });
      return draw(flash, resolved[0]!, cell, { id: 'a', price: to });
    };

    it('takes the up token on a rise', () => {
      expect(directionFor(100, 101)).toBe('--grid-flash-up');
    });

    it('takes the down token on a fall', () => {
      expect(directionFor(101, 100)).toBe('--grid-flash-down');
    });

    it('takes the neutral token when directional is off', () => {
      expect(directionFor(100, 101, { directional: false })).toBe('--grid-flash-neutral');
    });

    it('does not flash at all when the tokens are missing', () => {
      // Which means the application has not loaded the design system's
      // stylesheet. Inventing a colour there is how a palette acquires greens
      // nobody chose.
      vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: () => '' }));

      expect(directionFor(100, 101)).toBeNull();
    });

    it('honours a custom getDirection, for values that are not numbers', () => {
      expect(directionFor(100, 101, { getDirection: () => null })).toBeNull();
    });
  });
});
