import { describe, expect, it } from 'vite-plus/test';
import { resolveColumns } from '../columns/resolve-columns.js';
import { GridPipeline } from '../pipeline/grid-pipeline.js';
import { ModuleRegistry } from '../modules/module-registry.js';
import { KeyboardNavigation, type KeyboardOptions } from './keyboard-navigation.js';

interface Row {
  id: string;
}

const setup = (options: KeyboardOptions = {}) => {
  const pipeline = new GridPipeline<Row>({
    getRowId: (d) => d.id,
    viewport: {
      width: 900,
      height: 360,
      rowHeight: 32,
      headerHeight: 40,
      instanceWidth: 300,
      instanceGap: 0,
    },
  });
  pipeline.store.setRowData(Array.from({ length: 25 }, (_, i) => ({ id: `r${i}` })));

  const registry = new ModuleRegistry<Row>({
    pipeline,
    getColumns: () => resolveColumns<Row>([{ field: 'id' }, { colId: 'b' }, { colId: 'c' }]),
    dispatch: () => {},
  });
  registry.start();
  const settings: KeyboardOptions<Row> = options;
  const keyboard = new KeyboardNavigation<Row>(registry.focus, pipeline, () => settings);
  return { keyboard, focus: registry.focus };
};

const press = (
  keyboard: KeyboardNavigation<Row>,
  key: string,
  modifiers: Partial<KeyboardEvent> = {},
) => keyboard.handle({ key, ...modifiers } as KeyboardEvent);

const at = (focus: ReturnType<typeof setup>['focus']) => {
  const position = focus.focused.get();
  return position === null ? null : `${position.instanceId}/${position.rowKey}/${position.colId}`;
};

describe('KeyboardNavigation', () => {
  it('enters the grid on the first navigation key', () => {
    const { keyboard, focus } = setup();

    expect(press(keyboard, 'ArrowDown')).toBe(true);
    expect(at(focus)).toBe('instance-0/r0/id');
  });

  it('ignores a key that is not navigation when nothing is focused', () => {
    const { keyboard, focus } = setup();

    expect(press(keyboard, 'a')).toBe(false);
    expect(focus.focused.get()).toBeNull();
  });

  it('moves with the arrow keys', () => {
    const { keyboard, focus } = setup();
    press(keyboard, 'ArrowDown');

    press(keyboard, 'ArrowDown');
    expect(at(focus)).toBe('instance-0/r1/id');

    press(keyboard, 'ArrowRight');
    expect(at(focus)).toBe('instance-0/r1/b');

    press(keyboard, 'ArrowUp');
    expect(at(focus)).toBe('instance-0/r0/b');

    press(keyboard, 'ArrowLeft');
    expect(at(focus)).toBe('instance-0/r0/id');
  });

  it('jumps an instance with ctrl and an arrow', () => {
    const { keyboard, focus } = setup();
    press(keyboard, 'ArrowDown');

    press(keyboard, 'ArrowRight', { ctrlKey: true });

    expect(at(focus)).toBe('instance-1/r10/id');
  });

  it('jumps an instance with cmd on a Mac', () => {
    const { keyboard, focus } = setup();
    press(keyboard, 'ArrowDown');

    press(keyboard, 'ArrowRight', { metaKey: true });

    expect(at(focus)).toBe('instance-1/r10/id');
  });

  it('moves by column instead when instanceJump is off', () => {
    const { keyboard, focus } = setup({ instanceJump: false });
    press(keyboard, 'ArrowDown');

    press(keyboard, 'ArrowRight', { ctrlKey: true });

    expect(at(focus)).toBe('instance-0/r0/b');
  });

  it('pages by instance, because an instance is exactly a viewport of rows', () => {
    const { keyboard, focus } = setup();
    press(keyboard, 'ArrowDown');

    press(keyboard, 'PageDown');
    expect(at(focus)).toBe('instance-1/r10/id');

    press(keyboard, 'PageUp');
    expect(at(focus)).toBe('instance-0/r0/id');
  });

  it('moves to the ends of a row with Home and End', () => {
    const { keyboard, focus } = setup();
    press(keyboard, 'ArrowDown');

    press(keyboard, 'End');
    expect(at(focus)).toBe('instance-0/r0/c');

    press(keyboard, 'Home');
    expect(at(focus)).toBe('instance-0/r0/id');
  });

  it('moves to the ends of the grid with ctrl Home and End', () => {
    const { keyboard, focus } = setup();
    press(keyboard, 'ArrowDown');

    press(keyboard, 'End', { ctrlKey: true });
    expect(at(focus)).toBe('instance-2/r24/id');

    press(keyboard, 'Home', { ctrlKey: true });
    expect(at(focus)).toBe('instance-0/r0/id');
  });

  it('releases focus on Escape, so Tab leaves the grid', () => {
    const { keyboard, focus } = setup();
    press(keyboard, 'ArrowDown');

    expect(press(keyboard, 'Escape')).toBe(true);
    expect(focus.focused.get()).toBeNull();
  });

  it('reports a key it did not handle, so the page keeps its own shortcuts', () => {
    const { keyboard } = setup();
    press(keyboard, 'ArrowDown');

    expect(press(keyboard, 'k')).toBe(false);
  });

  it('reports unhandled when a move is refused at an edge', () => {
    const { keyboard } = setup();
    press(keyboard, 'ArrowDown');

    // Up out of the first row now enters the header; only above that is there
    // nothing left to move to.
    expect(press(keyboard, 'ArrowUp')).toBe(true);
    expect(press(keyboard, 'ArrowUp')).toBe(false);
  });

  it('moves with Shift held, which means nothing to an arrow here', () => {
    const { keyboard, focus } = setup();
    press(keyboard, 'ArrowDown');

    expect(press(keyboard, 'ArrowDown', { shiftKey: true })).toBe(true);
    expect(at(focus)).toBe('instance-0/r1/id');
  });
});
