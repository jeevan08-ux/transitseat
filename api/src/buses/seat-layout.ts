export type BusType = 'SEATER' | 'SLEEPER';

export interface GeneratedSeat {
  label: string;
  rowNo: number;
  colNo: number;
  deck: 'LOWER' | 'UPPER';
}

export const LAYOUT_SHAPE = {
  SEATER: { columns: 4, aisleAfter: 2, decks: 1 }, 
  SLEEPER: { columns: 3, aisleAfter: 1, decks: 2 }, 
} as const;

const COLUMN_LETTERS = ['A', 'B', 'C', 'D'];

export function generateSeatLayout(
  type: BusType,
  rows: number,
): GeneratedSeat[] {
  if (!Number.isInteger(rows) || rows < 1 || rows > 20) {
    throw new Error('rows must be a whole number from 1 to 20');
  }

  const { columns, decks } = LAYOUT_SHAPE[type];
  const deckList = decks === 2 ? (['LOWER', 'UPPER'] as const) : (['LOWER'] as const);
  const seats: GeneratedSeat[] = [];

  for (const deck of deckList) {
    const prefix = decks === 2 ? (deck === 'LOWER' ? 'L' : 'U') : '';
    for (let row = 1; row <= rows; row++) {
      for (let col = 1; col <= columns; col++) {
        seats.push({
          label: `${prefix}${row}${COLUMN_LETTERS[col - 1]}`,
          rowNo: row,
          colNo: col,
          deck,
        });
      }
    }
  }
  return seats;
}