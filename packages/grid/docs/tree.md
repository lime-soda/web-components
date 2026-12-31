# Tree data

Rows inside other rows, that open and close. Every row is one of yours, including the
headings: a heading is a row that others name as their parent.

```ts
import { TreeModule } from '@lime-soda/grid/tree';

interface Quote {
  id: string;
  instrument: string;
  price?: number;
  groupId?: string;
}

grid.gridOptions = {
  columns: [{ field: 'instrument' }, { field: 'price', valueType: 'number' }],
  modules: [new TreeModule<Quote>()],
  tree: { getParentId: (row) => row.groupId, defaultExpanded: true },
};
grid.rowData = [
  { id: 'limes', instrument: 'Lime Sodas' },
  { id: 'LIME4', instrument: 'Lime No. 4', price: 101.25, groupId: 'limes' },
];
```

Say how rows relate with `getParentId`, or with `getHierarchy` if a row knows the ids of all
the rows above it. One of them is needed.

The grid does not add up a group's values. Put a total in the heading's own row, and send an
update when it changes.

Every column and function is given the headings as well as the rows under them. If the two are
different types, say so, and test for which one you have:

```ts
type Row =
  | { kind: 'heading'; id: string; name: string }
  | { kind: 'quote'; id: string; name: string; groupId: string; bid: number; offer: number };

const spread: ColumnDef<Row, number | undefined> = {
  colId: 'spread',
  valueType: 'number',
  valueGetter: ({ data }) => (data.kind === 'quote' ? data.offer - data.bid : undefined),
};
const getParentId = (row: Row) => (row.kind === 'quote' ? row.groupId : null);
```

To keep headings from being [edited](./editing.md), use the same test in `editable`.

An update that gives a row another parent moves it there.

Rows are sorted within their parent. To select a whole group by its heading, see
[Selection](./selection.md#groups).

## Options

Set under `tree` in the grid options, or with `setTree`.

<!-- api type TreeModuleOptions modules/tree -->

| Name               | Type                                              | Description                                                                                                                                |
| ------------------ | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `getParentId?`     | `(data: TData) => string \| null \| undefined`    | Self-referential form: the id of a row's parent, or null/undefined at root.                                                                |
| `getHierarchy?`    | `(data: TData) => readonly string[] \| undefined` | Path form: ancestor ids from root down to (but excluding) the row itself.                                                                  |
| `treeColumn?`      | `string \| null`                                  | colId of the column carrying the indent and expander. Defaults to the first column. `null` draws neither, for a module that draws its own. |
| `defaultExpanded?` | `boolean \| ((data: TData) => boolean)`           | Which rows start expanded. `true` for all of them, or a test. None by default.                                                             |
| `retainAncestors?` | `boolean`                                         | Keep ancestors of surviving rows even when a filter dropped them, so a match deep in the tree stays reachable. On by default.              |
| `labels?`          | `{ expand?: string; collapse?: string }`          | What the expander is called, for another language.                                                                                         |

<!-- /api -->

## Methods

<!-- api type GridApi modules/tree -->

| Method                                             | Description                                                |
| -------------------------------------------------- | ---------------------------------------------------------- |
| `getTree(): Readonly<TreeModuleOptions<TData>>`    | The tree settings.                                         |
| `setTree(options: TreeModuleOptions<TData>): void` | Replaces the settings, as `tree` in the grid options does. |
| `isExpanded(id: string): boolean`                  | Whether a row is expanded.                                 |
| `setExpanded(id: string, expanded: boolean): void` | Expands or collapses a row.                                |
| `toggleExpanded(id: string): void`                 | Expands a collapsed row, and collapses an expanded one.    |
| `expandAll(): void`                                | Expands every row that has children.                       |
| `collapseAll(): void`                              | Collapses every row.                                       |
| `getPath(id: string): readonly string[]`           | Ancestor ids from root down to the row's parent.           |

<!-- /api -->

## Events

| Event                       | Sent when                       | `detail`            |
| --------------------------- | ------------------------------- | ------------------- |
| `ls-grid-expansion-changed` | A row was expanded or collapsed | `{ ids, expanded }` |

`ids` are the rows that changed, and `expanded` every row that is now open.
