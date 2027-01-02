import '@lime-soda/tokens/variables.css';
import '@lime-soda/grid/layouts';
import type { Grid } from '@lime-soda/grid';
import { SortModule } from '@lime-soda/grid/sort';

interface Drink {
  id: string;
  name: string;
  price: number;
}

const grid = document.querySelector<Grid<Drink>>('ls-grid')!;

grid.gridOptions = {
  columns: [
    { field: 'name', headerName: 'Drink', width: 200 },
    { field: 'price', headerName: 'Price', width: 80, valueType: 'number' },
  ],
  modules: [new SortModule<Drink>()],
  ariaLabel: 'Drinks',
};

grid.rowData = [
  { id: 'otter', name: 'Fizzy Otter Lime Soda', price: 1.25 },
  { id: 'goose', name: 'Dizzy Goose Cola', price: 0.95 },
];
