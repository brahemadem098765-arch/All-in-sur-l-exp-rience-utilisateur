export const EUROPEAN_WHEEL_ORDER = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
  5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
] as const;

const RED_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

export type EuroBetType =
  | 'straight' // 0..36 (36x return = 35:1)
  | 'red'
  | 'black'
  | 'even'
  | 'odd'
  | 'low'      // 1..18
  | 'high'     // 19..36
  | 'dozen1'   // 1..12
  | 'dozen2'   // 13..24
  | 'dozen3'   // 25..36
  | 'col1'     // n % 3 === 1
  | 'col2'     // n % 3 === 2
  | 'col3';    // n !== 0 && n % 3 === 0

export interface EuroRouletteBet {
  type: EuroBetType;
  number?: number;
  stake: number;
}

export function getEuroPocketColor(n: number): 'green' | 'red' | 'black' {
  if (n === 0) return 'green';
  return RED_NUMBERS.has(n) ? 'red' : 'black';
}

export function getEuroMultiplier(type: EuroBetType): number {
  if (type === 'straight') return 36;
  if (
    type === 'dozen1' ||
    type === 'dozen2' ||
    type === 'dozen3' ||
    type === 'col1' ||
    type === 'col2' ||
    type === 'col3'
  ) {
    return 3;
  }
  return 2;
}

export function spinEuropeanWheel(rng: () => number = Math.random): number {
  return Math.floor(rng() * 37);
}

export function evaluateEuroBet(
  bet: EuroRouletteBet,
  winningNumber: number
): { won: boolean; payout: number } {
  const n = winningNumber;
  const col = getEuroPocketColor(n);
  let won = false;

  switch (bet.type) {
    case 'straight':
      won = bet.number === n;
      break;
    case 'red':
      won = col === 'red';
      break;
    case 'black':
      won = col === 'black';
      break;
    case 'even':
      won = n !== 0 && n % 2 === 0;
      break;
    case 'odd':
      won = n !== 0 && n % 2 === 1;
      break;
    case 'low':
      won = n >= 1 && n <= 18;
      break;
    case 'high':
      won = n >= 19 && n <= 36;
      break;
    case 'dozen1':
      won = n >= 1 && n <= 12;
      break;
    case 'dozen2':
      won = n >= 13 && n <= 24;
      break;
    case 'dozen3':
      won = n >= 25 && n <= 36;
      break;
    case 'col1':
      won = n !== 0 && n % 3 === 1;
      break;
    case 'col2':
      won = n !== 0 && n % 3 === 2;
      break;
    case 'col3':
      won = n !== 0 && n % 3 === 0;
      break;
  }

  return {
    won,
    payout: won ? bet.stake * getEuroMultiplier(bet.type) : 0,
  };
}
