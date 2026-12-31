import { LitElement, html } from 'lit';
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { userEvent } from 'vite-plus/test/browser';
import '../../layouts.js';
import type { GridOptions } from '../../controller/grid-controller.js';
import type { ColumnDef } from '../../columns/types.js';
import type { Grid } from '../../components/grid.js';
import type { GridModule } from '../types.js';
import { SelectionModule } from '../selection/index.js';
import { EditModule } from './index.js';

/**
 * Editing with real key presses, through to the value the row ends up holding.
 *
 * Real ones because an editor's first character is a key the grid received and
 * the rest are keys the input did, and what a native number or date input makes
 * of each is the browser's business. Setting `value` and dispatching `input`,
 * as a story can, skips every part of that.
 */

interface Trade {
  id: string;
  name: string;
  price: number | undefined;
  traded: unknown;
  settled?: boolean | undefined;
}

let grid: Grid<Trade> | undefined;

afterEach(() => {
  grid?.remove();
  grid = undefined;
});

const settle = () => new Promise((resolve) => setTimeout(resolve, 60));

/** Every element under the grid, shadow roots included. */
function* walk(root: ParentNode): Generator<Element> {
  for (const element of root.querySelectorAll('*')) {
    yield element;
    if (element.shadowRoot) yield* walk(element.shadowRoot);
  }
}

const find = <T extends Element>(selector: string): T | undefined =>
  [...walk(grid!.shadowRoot!)].find((element) => element.matches(selector)) as T | undefined;

const field = () => find<HTMLInputElement>('input');

async function mount(
  column: ColumnDef<Trade>,
  row: Partial<Trade> = {},
  before: GridModule<Trade>[] = [],
  options: Partial<GridOptions<Trade>> = {},
): Promise<void> {
  const created = document.createElement('ls-grid') as Grid<Trade>;
  grid = created;
  created.style.cssText = 'display:block;width:400px;height:200px';
  created.gridOptions = {
    layout: 'stack',
    columns: [{ width: 200, editable: true, ...column }],
    modules: [...before, new EditModule<Trade>()],
    ...options,
  };
  created.rowData = [{ id: 'a', name: 'Lime', price: 100, traded: undefined, ...row }];
  document.body.append(created);
  await settle();
  find<HTMLElement>('ls-grid-cell')!.focus();
  await settle();
}

const press = async (keys: string): Promise<void> => {
  await userEvent.keyboard(keys);
  await settle();
};

const row = () => grid!.api.getRow('a') as unknown as Trade;

describe('typing over a cell', () => {
  it('keeps every character, the one that opened the editor included', async () => {
    await mount({ field: 'name' });

    await press('X');
    await press('YZ{Enter}');

    expect(row().name).toBe('XYZ');
  });

  it('commits a single character', async () => {
    await mount({ field: 'price', valueType: 'number' });

    await press('7');
    await press('{Enter}');

    expect(row().price).toBe(7);
  });

  it('keeps the sign that opened a number', async () => {
    // A number input holds a lone minus as something half-typed and will not
    // take it as a value, so putting it there any other way loses it — and a
    // lost sign is a wrong number that looks like a right one.
    await mount({ field: 'price', valueType: 'number' });

    await press('-');
    await press('12.5{Enter}');

    expect(row().price).toBe(-12.5);
  });
});

describe('an open editor', () => {
  it('keeps what is being typed when the value ticks underneath it', async () => {
    await mount({ field: 'price', valueType: 'number' });
    await press('{Enter}');
    await press('55');

    grid!.api.applyTransaction({ update: [{ ...row(), price: 101 }] });
    await settle();
    await press('5{Enter}');

    expect(row().price).toBe(555);
  });

  it('writes nothing over a tick when what was typed is not a value', async () => {
    await mount({ field: 'price', valueType: 'number' });
    await press('{Enter}');
    await press('12e');

    grid!.api.applyTransaction({ update: [{ ...row(), price: 101 }] });
    await settle();
    await press('{Enter}');

    expect(row().price).toBe(101);
  });

  it('keeps its keys from modules registered before it', async () => {
    // Selection claims Space, and is offered a key before the edit module is.
    await mount({ field: 'name' }, {}, [new SelectionModule<Trade>()], {
      selection: { checkboxColumn: false },
    });
    await press('{F2}');

    await press('Lime No. 30{Enter}');

    expect(row().name).toBe('Lime No. 30');
  });
});

describe('a value that is refused', () => {
  const cell = () => find<HTMLElement>('ls-grid-cell')!;

  it('says so on the field and the cell until it is changed', async () => {
    await mount({ field: 'price', valueType: 'number', valueSetter: () => undefined });
    const ring = getComputedStyle(cell()).outlineColor;

    await press('7{Enter}');

    expect(field()!.getAttribute('aria-invalid')).toBe('true');
    expect(cell().getAttribute('aria-invalid')).toBe('true');
    expect(getComputedStyle(cell()).outlineColor).not.toBe(ring);
    expect(field()!.value).toBe('7');

    await press('1');

    expect(field()!.hasAttribute('aria-invalid')).toBe(false);
    expect(cell().hasAttribute('aria-invalid')).toBe(false);

    await press('{Enter}{Escape}');
    expect(field()).toBeUndefined();
    expect(cell().hasAttribute('aria-invalid')).toBe(false);
    expect(row().price).toBe(100);
  });

  it('includes text that is not a number, which can be finished', async () => {
    await mount({ field: 'price', valueType: 'number' });
    const reasons: string[] = [];
    grid!.addEventListener('ls-grid-cell-edit-refused', (event) =>
      reasons.push(event.detail.reason),
    );

    await press('-{Enter}');
    expect(field()).toBeDefined();
    expect(reasons).toEqual(['unreadable']);

    await press('5{Enter}');
    expect(row().price).toBe(-5);
  });
});

describe('a number cell', () => {
  it('is a number input', async () => {
    await mount({ field: 'price', valueType: 'number' });
    await press('{Enter}');

    expect(field()!.type).toBe('number');
    expect(field()!.value).toBe('100');
  });

  it('rejects what is not a number rather than keeping the start of it', async () => {
    await mount({ field: 'price', valueType: 'number' });
    await press('{Enter}');

    await press('12e{Enter}');

    expect(row().price).toBe(100);
  });

  it('can be emptied', async () => {
    await mount({ field: 'price', valueType: 'number' });
    await press('{Enter}');

    await press('{Backspace}{Enter}');

    expect(row().price).toBeUndefined();
  });

  it('is not changed by scrolling over it', async () => {
    await mount({ field: 'price', valueType: 'number' });
    await press('{Enter}');

    const wheel = new WheelEvent('wheel', {
      deltaY: 100,
      bubbles: true,
      composed: true,
      cancelable: true,
    });
    field()!.dispatchEvent(wheel);

    expect(wheel.defaultPrevented).toBe(true);
  });
});

describe('a date cell', () => {
  /** Sets the day as the picker does; typed segments follow the machine's locale. */
  const pick = async (day: string): Promise<void> => {
    await userEvent.fill(field()!, day);
    await press('{Enter}');
  };

  it('is a date input showing the day the cell shows', async () => {
    await mount({ field: 'traded', valueType: 'date' }, { traded: new Date(2026, 2, 5, 23, 30) });
    await press('{Enter}');

    expect(field()!.type).toBe('date');
    expect(field()!.value).toBe('2026-03-05');
  });

  it('keeps a Date a Date, and its time of day', async () => {
    const before = new Date(2026, 2, 5, 23, 30);
    await mount({ field: 'traded', valueType: 'date' }, { traded: before });
    await press('{Enter}');

    await pick('2030-01-02');

    expect(row().traded).toEqual(new Date(2030, 0, 2, 23, 30));
    // The row's old date belongs to the old row.
    expect(before).toEqual(new Date(2026, 2, 5, 23, 30));
  });

  it('keeps an epoch an epoch', async () => {
    const before = new Date(2026, 2, 5, 9).getTime();
    await mount({ field: 'traded', valueType: 'date' }, { traded: before });
    await press('{Enter}');

    await pick('2030-01-02');

    expect(row().traded).toBe(new Date(2030, 0, 2, 9).getTime());
  });

  it('keeps a written day a written day', async () => {
    await mount({ field: 'traded', valueType: 'date' }, { traded: '2026-03-05' });
    await press('{Enter}');
    expect(field()!.value).toBe('2026-03-05');

    await pick('2030-01-02');

    expect(row().traded).toBe('2030-01-02');
  });

  it('keeps a timestamp a timestamp', async () => {
    const before = new Date(2026, 2, 5, 9).toISOString();
    await mount({ field: 'traded', valueType: 'date' }, { traded: before });
    await press('{Enter}');

    await pick('2030-01-02');

    expect(row().traded).toBe(new Date(2030, 0, 2, 9).toISOString());
  });

  it('can be emptied', async () => {
    await mount({ field: 'traded', valueType: 'date' }, { traded: new Date(2026, 2, 5) });
    await press('{Enter}');

    await pick('');

    expect(row().traded).toBeUndefined();
  });

  it('gives an empty cell a Date', async () => {
    await mount({ field: 'traded', valueType: 'date' });
    await press('{Enter}');

    await pick('2030-01-02');

    expect(row().traded).toEqual(new Date(2030, 0, 2));
  });

  it('is left alone when nothing is changed', async () => {
    const before = new Date(2026, 2, 5, 23, 30);
    await mount({ field: 'traded', valueType: 'date' }, { traded: before });

    await press('{Enter}');
    await press('{Enter}');

    expect(row().traded).toBe(before);
  });

  it('does not open for a typed character it would have to drop', async () => {
    await mount({ field: 'traded', valueType: 'date' }, { traded: new Date(2026, 2, 5) });

    await press('2');

    expect(field()).toBeUndefined();
  });
});

describe('a true or false cell', () => {
  const settled = { field: 'settled', valueType: 'boolean', headerName: 'Settled' } as const;

  it('is a checkbox showing the value, named after its column', async () => {
    await mount(settled, { settled: true });
    await press('{Enter}');

    expect(field()!.type).toBe('checkbox');
    expect(field()!.checked).toBe(true);
    expect(field()!.getAttribute('aria-label')).toBe('Settled');
    expect(field()!.matches(':focus')).toBe(true);
  });

  it('is changed with Space and saved with Enter', async () => {
    await mount(settled, { settled: false });
    await press('{Enter}');

    await press(' ');
    expect(row().settled).toBe(false);
    await press('{Enter}');

    expect(row().settled).toBe(true);
  });

  it('is put back by Escape', async () => {
    await mount(settled, { settled: false });
    await press('{Enter}');

    await press(' {Escape}');

    expect(field()).toBeUndefined();
    expect(row().settled).toBe(false);
  });

  it('stays open while it is clicked, beside the box as well as on it', async () => {
    await mount(settled, { settled: false });
    await press('{Enter}');

    await userEvent.click(find('ls-grid-boolean-editor')!, { position: { x: 5, y: 5 } });
    await settle();
    expect(field()?.checked).toBe(false);

    await userEvent.click(field()!);
    await settle();
    expect(field()?.checked).toBe(true);
    expect(row().settled).toBe(false);
  });

  it('can still be put back after two quick clicks', async () => {
    await mount(settled, { settled: false });
    await press('{Enter}');

    await press(' ');
    await userEvent.dblClick(field()!);
    await press('{Escape}');

    expect(row().settled).toBe(false);
  });

  it('does not select the row it is on', async () => {
    const selection = new SelectionModule<Trade>();
    await mount(settled, { settled: false }, [selection], {
      selection: { checkboxColumn: false, clickToSelect: true },
    });
    // Enter belongs to selection when it is registered first.
    await press('{F2}');

    await press(' ');
    await userEvent.click(field()!);
    await settle();

    expect(grid!.api.selection.getRowIds()).toEqual([]);
  });

  it('leaves an empty cell empty when nothing is changed', async () => {
    await mount(settled);
    await press('{Enter}');

    await press('{Enter}');

    expect(row().settled).toBeUndefined();
  });

  it('does not open for a typed character', async () => {
    await mount(settled, { settled: false });

    await press('y');

    expect(field()).toBeUndefined();
  });

  it.each(['start', 'center', 'end'] as const)(
    'puts the box where the text was: %s',
    async (align) => {
      await mount({ ...settled, align }, { settled: true });
      const content = find<HTMLElement>('[part="cell-content"]')!;
      const range = document.createRange();
      range.selectNodeContents(content);
      const middle = (box: DOMRect) => box.y + box.height / 2;
      const text = range.getBoundingClientRect();
      const height = find('ls-grid-cell')!.getBoundingClientRect().height;

      await press('{Enter}');

      const box = field()!.getBoundingClientRect();
      const edge = { start: 'left', center: 'x', end: 'right' } as const;
      if (align === 'center') {
        expect(box.x + box.width / 2).toBeCloseTo(text.x + text.width / 2, 0);
      } else {
        expect(Math.abs(box[edge[align]] - text[edge[align]])).toBeLessThanOrEqual(1);
      }
      expect(Math.abs(middle(box) - middle(text))).toBeLessThanOrEqual(1);
      expect(find('ls-grid-cell')!.getBoundingClientRect().height).toBe(height);
    },
  );
});

describe('a column that names its own editor', () => {
  class PlainEditor extends LitElement {
    override render(): unknown {
      return html`<input aria-label="Plain" />`;
    }
    focusEditor(): void {
      this.shadowRoot!.querySelector('input')!.focus();
    }
  }
  customElements.define('plain-editor', PlainEditor);

  it.each(['number', 'date', 'boolean'] as const)(
    'gets it, whatever the value type: %s',
    async (type) => {
      await mount({ field: 'price', valueType: type, cellEditor: 'plain-editor' });

      await press('{Enter}');

      expect(find('plain-editor')).toBeDefined();
      expect(field()!.type).toBe('text');
    },
  );
});
