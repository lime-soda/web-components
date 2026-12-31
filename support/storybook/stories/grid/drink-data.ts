/** A drink on the soda exchange, or the kind of drink a group of them is. */
export interface Drink {
  id: string;
  /** Null for a kind of drink; that kind's id for a drink of it. */
  parentId: string | null;
  name: string;
  /** The price the day started at, which the change is measured from. */
  open: number;
  last: number;
  /** Cans traded today. */
  volume: number;
}

/** What the exchange lists: the heading of each group, and what one is called. */
const KINDS = [
  ['Lime Sodas', 'Lime Soda'],
  ['Colas', 'Cola'],
  ['Ginger Beers', 'Ginger Beer'],
  ['Lemonades', 'Lemonade'],
  ['Cream Sodas', 'Cream Soda'],
  ['Tonics', 'Tonic'],
  ['Root Beers', 'Root Beer'],
  ['Orangeades', 'Orangeade'],
  ['Iced Teas', 'Iced Tea'],
  ['Cherryades', 'Cherryade'],
  ['Sparkling Waters', 'Sparkling Water'],
  ['Elderflower Fizzes', 'Elderflower Fizz'],
  ['Barley Waters', 'Barley Water'],
  ['Cold Brews', 'Cold Brew'],
  ['Milkshakes', 'Milkshake'],
  ['Smoothies', 'Smoothie'],
  ['Cordials', 'Cordial'],
  ['Mocktails', 'Mocktail'],
] as const;

/** Made up, all of them. */
const MAKERS = [
  'Fizzy Otter',
  'Captain Burp',
  'Old Badger',
  'Tin Whistle',
  'Dizzy Goose',
  'Professor Bubbles',
  'Moon Moth',
  'Lucky Kettle',
  'Soggy Biscuit',
  'Grumpy Heron',
];

const SIZES = ['250ml', '330ml', '500ml', '750ml', '1L', '2L'];

/** The volume that fills the bar. */
export const BUSIEST = 10_000;

/** Deterministic PRNG, so a story looks the same on every reload. */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateDrinks(kindCount: number, drinkCount: number, seed = 42): Drink[] {
  const random = mulberry32(seed);
  const pick = <T>(from: readonly T[]): T => from[Math.floor(random() * from.length)]!;
  const rows: Drink[] = [];
  const perKind = Math.ceil(drinkCount / kindCount);

  for (let k = 0; k < kindCount; k += 1) {
    const kindId = `kind-${k}`;
    const [heading, drink] = KINDS[k % KINDS.length]!;
    rows.push({ id: kindId, parentId: null, name: heading, open: 0, last: 0, volume: 0 });

    for (let i = 0; i < perKind && rows.length < drinkCount + kindCount; i += 1) {
      const open = 0.5 + random() * 4;

      rows.push({
        id: `${kindId}-drink-${i}`,
        parentId: kindId,
        name: `${pick(MAKERS)} ${drink} ${pick(SIZES)}`,
        open,
        last: open * (0.95 + random() * 0.1),
        volume: Math.floor(random() * BUSIEST),
      });
    }
  }

  return rows;
}

/** One frame of the market: a batch of drinks with new prices and volumes. */
export function tick(rows: readonly Drink[], count: number, random = Math.random): Drink[] {
  const updates: Drink[] = [];
  const drinks = rows.filter((row) => row.parentId !== null);
  if (drinks.length === 0) return updates;

  for (let i = 0; i < count; i += 1) {
    const row = drinks[Math.floor(random() * drinks.length)]!;

    updates.push({
      ...row,
      last: Math.max(0.01, row.last * (1 + (random() - 0.5) * 0.02)),
      volume: row.volume + Math.floor(random() * 500),
    });
  }

  return updates;
}
