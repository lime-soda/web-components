import type { ColumnDef, Grid, GridModule, GridOptions } from '@lime-soda/grid';
import '@lime-soda/grid/layouts';
import { CellFlashModule } from '@lime-soda/grid/cell-flash';
import { ClipboardModule } from '@lime-soda/grid/clipboard';
import { EditModule } from '@lime-soda/grid/edit';
import { FilterModule } from '@lime-soda/grid/filter';
import { SelectionModule } from '@lime-soda/grid/selection';
import { TreeSelectionModule } from '@lime-soda/grid/selection/tree';
import { SortModule } from '@lime-soda/grid/sort';
import { TreeModule } from '@lime-soda/grid/tree';
import type { Input } from '@lime-soda/input';
import { LitElement, css, html, nothing } from 'lit';
import { createRef, ref } from 'lit/directives/ref.js';
// The same drinks as Storybook's stories, so there is one exchange to keep up.
import { type Drink, generateDrinks, tick } from '../../storybook/stories/grid/drink-data.ts';

/** The share of the drinks that change at a time, and how long between, in milliseconds. */
const SHARE = 0.05;
const INTERVAL = 250;

const isKind = (drink: Drink) => drink.parentId === null;
const getParentId = (drink: Drink) => drink.parentId;

/**
 * The soda exchange: a live grid, with the features a page is about.
 *
 * `features` names them: `tree`, `sort`, `filter`, `selection`, `edit`, `clipboard`,
 * `flash` and `layouts`. Each adds its module, and the controls to try it with. `flash`
 * also opens the market, unless the reader has asked for less movement.
 */
export class DocsExchange extends LitElement {
  static override properties = {
    features: {},
    kinds: { type: Number },
    drinks: { type: Number },
    open: { state: true },
    layout: {},
    said: { state: true },
  };

  static override styles = css`
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--ls-spacing-component-md);
    }

    .controls {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--ls-spacing-component-md);
      font: var(--ls-typography-body-default);
    }

    .controls:empty {
      display: none;
    }

    [role='status'] {
      color: var(--ls-color-text-muted);
    }

    ls-grid {
      flex: 1;
      min-height: 0;
      border: var(--ls-size-border-width-thin) solid var(--ls-color-border-default);
      border-radius: var(--ls-radius-md);
      overflow: clip;
    }
  `;

  declare features: string;
  declare kinds: number;
  declare drinks: number;
  declare private open: boolean;
  declare layout: 'flow' | 'stack';
  declare private said: string;

  private readonly grid = createRef<Grid<Drink>>();
  private options: GridOptions<Drink> | undefined;
  private rows: Drink[] = [];
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor() {
    super();
    this.features = '';
    this.kinds = 6;
    this.drinks = 240;
    this.open = false;
    this.layout = 'flow';
    this.said = '';
  }

  private has(feature: string): boolean {
    return this.features.split(' ').includes(feature);
  }

  override connectedCallback() {
    super.connectedCallback();
    if (this.has('flash') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.openMarket();
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.closeMarket();
  }

  private openMarket = () => {
    this.open = true;
    this.timer = setInterval(() => {
      const grid = this.grid.value;
      // Nobody is watching a tab that is hidden, and it would all flash on return.
      if (!grid?.hasUpdated || document.hidden) return;
      const update = tick(this.rows, Math.ceil(this.rows.length * SHARE));
      grid.api.applyTransaction({ update });
    }, INTERVAL);
  };

  private closeMarket = () => {
    this.open = false;
    clearInterval(this.timer);
  };

  override willUpdate() {
    if (this.options) return;
    const tree = this.has('tree');
    const all = generateDrinks(this.kinds, this.drinks);
    this.rows = tree ? all : all.filter((drink) => !isKind(drink));

    const number = (field: 'last' | 'volume'): ColumnDef<Drink> => ({
      field,
      valueType: 'number',
      valueGetter: ({ data }) => (isKind(data) ? undefined : data[field]),
      editable: ({ data }) => this.has('edit') && !isKind(data),
    });
    const modules: GridModule<Drink>[] = [];
    if (tree) modules.push(new TreeModule<Drink>());
    if (this.has('sort')) modules.push(new SortModule<Drink>());
    if (this.has('filter')) modules.push(new FilterModule<Drink>());
    if (this.has('selection')) modules.push(new SelectionModule<Drink>());
    if (this.has('selection') && tree) modules.push(new TreeSelectionModule<Drink>());
    if (this.has('edit')) modules.push(new EditModule<Drink>());
    if (this.has('clipboard')) modules.push(new ClipboardModule<Drink>());
    if (this.has('flash')) modules.push(new CellFlashModule<Drink>());

    this.options = {
      columns: [
        { field: 'name', headerName: 'Drink', width: 220, enableCellFlash: false },
        {
          ...number('last'),
          headerName: 'Last',
          width: 64,
          valueFormatter: ({ value }) => (value === undefined ? '' : (value as number).toFixed(2)),
        },
        {
          colId: 'change',
          headerName: 'Change',
          width: 72,
          valueType: 'number',
          valueGetter: ({ data }) => (isKind(data) ? undefined : (data.last / data.open - 1) * 100),
          valueFormatter: ({ value }) =>
            value === undefined
              ? ''
              : `${(value as number) > 0 ? '+' : ''}${(value as number).toFixed(2)}%`,
        },
        { ...number('volume'), headerName: 'Volume', width: 72 },
      ],
      modules,
      layout: this.layout,
      ariaLabel: 'Soda exchange',
      ...(tree && { tree: { getParentId, defaultExpanded: true } }),
      ...(tree && this.has('selection') && { treeSelection: { getParentId } }),
    };
  }

  private filter = (event: Event) => {
    const text = (event.target as Input).value.trim().toLowerCase();
    this.grid.value!.api.setOption(
      'filter',
      text === '' ? null : (drink) => drink.name.toLowerCase().includes(text),
    );
  };

  private setLayout = () => {
    this.layout = this.layout === 'flow' ? 'stack' : 'flow';
    const grid = this.grid.value!;
    grid.gridOptions = { ...grid.gridOptions!, layout: this.layout };
  };

  private copy = async () => {
    await this.grid.value!.api.clipboard.copy();
    this.said = 'Copied. Paste it into a spreadsheet.';
  };

  private controls() {
    const button = (label: string, press: () => unknown) =>
      html`<ls-button size="sm" variant="outline" @click=${press}>${label}</ls-button>`;
    const api = () => this.grid.value!.api;
    return [
      this.has('filter') &&
        html`<ls-input
          type="search"
          aria-label="Filter drinks"
          placeholder="Filter drinks"
          @ls-input=${this.filter}
        ></ls-input>`,
      this.has('flash') &&
        (this.open
          ? button('Close the market', this.closeMarket)
          : button('Open the market', this.openMarket)),
      this.has('layouts') &&
        button(this.layout === 'flow' ? 'Stack the rows' : 'Flow the rows', this.setLayout),
      this.has('tree') && button('Expand all', () => api().tree.expandAll()),
      this.has('tree') && button('Collapse all', () => api().tree.collapseAll()),
      this.has('sort') && button('Clear the sort', () => api().sort.clear()),
      this.has('clipboard') && button('Copy', this.copy),
    ].map((control) => control || nothing);
  }

  override render() {
    return html`
      <div class="controls">${this.controls()}<span role="status">${this.said}</span></div>
      <ls-grid
        ${ref(this.grid)}
        .gridOptions=${this.options}
        .rowData=${this.rows}
        @ls-grid-selection-changed=${({
          detail,
        }: HTMLElementEventMap['ls-grid-selection-changed']) => {
          this.said = `${detail.count} selected`;
        }}
        @ls-grid-copy-failed=${() => {
          this.said = 'The browser refused the copy.';
        }}
      ></ls-grid>
    `;
  }
}

if (!customElements.get('docs-exchange')) customElements.define('docs-exchange', DocsExchange);
