/** Strict, deterministic Connect Four rules shared by browser and Node tests. */
namespace ConnectFourCore {
  export const ROWS = 6;
  export const COLUMNS = 7;
  export const CONNECT = 4;
  export type Player = 1 | 2;
  export type Cell = 0 | Player;
  export type Board = readonly Cell[];

  export interface DropAction {
    readonly column: number;
  }

  export interface PlayerView {
    readonly board: Board;
    readonly legalColumns: readonly number[];
    readonly winner: Player | 0 | 3;
  }

  export interface DropResult {
    readonly board: Cell[];
    readonly row: number;
    readonly column: number;
    readonly winner: Player | 0 | 3;
  }

  const DIRECTIONS: ReadonlyArray<readonly [number, number]> = [
    [0, 1], [1, 0], [1, 1], [1, -1]
  ];

  export function isPlayer(value: unknown): value is Player {
    return value === 1 || value === 2;
  }

  export function isBoard(value: unknown): value is Board {
    if (!Array.isArray(value) || value.length !== ROWS * COLUMNS) return false;
    for (let column = 0; column < COLUMNS; column++) {
      let foundEmpty = false;
      for (let row = ROWS - 1; row >= 0; row--) {
        const cell = value[row * COLUMNS + column] as unknown;
        if (cell !== 0 && cell !== 1 && cell !== 2) return false;
        if (cell === 0) foundEmpty = true;
        else if (foundEmpty) return false;
      }
    }
    return true;
  }

  function countDirection(board: Board, row: number, column: number, player: Player,
    rowStep: number, columnStep: number): number {
    let count = 0;
    let r = row + rowStep;
    let c = column + columnStep;
    while (r >= 0 && r < ROWS && c >= 0 && c < COLUMNS && board[r * COLUMNS + c] === player) {
      count++;
      r += rowStep;
      c += columnStep;
    }
    return count;
  }

  export function hasWon(board: Board, row: number, column: number, player: Player): boolean {
    if (!isBoard(board) || !isPlayer(player) || !Number.isInteger(row) || !Number.isInteger(column) ||
        row < 0 || row >= ROWS || column < 0 || column >= COLUMNS || board[row * COLUMNS + column] !== player) return false;
    return DIRECTIONS.some(([dr, dc]) => 1 + countDirection(board, row, column, player, dr, dc) +
      countDirection(board, row, column, player, -dr, -dc) >= CONNECT);
  }

  export function legalColumns(board: Board): number[] {
    if (!isBoard(board)) return [];
    const columns: number[] = [];
    for (let column = 0; column < COLUMNS; column++) {
      if (board[column] === 0) columns.push(column);
    }
    return columns;
  }

  export function drop(board: Board, player: Player, column: number): DropResult | null {
    if (!isBoard(board) || !isPlayer(player) || !Number.isInteger(column) || column < 0 || column >= COLUMNS) return null;
    let row = ROWS - 1;
    while (row >= 0 && board[row * COLUMNS + column] !== 0) row--;
    if (row < 0) return null;
    const next = board.slice() as Cell[];
    next[row * COLUMNS + column] = player;
    const winner = hasWon(next, row, column, player) ? player : next.every(cell => cell !== 0) ? 3 : 0;
    return { board: next, row, column, winner };
  }
  function boardWinner(board: Board): Player | 0 | 3 {
    for (let row = 0; row < ROWS; row++) {
      for (let column = 0; column < COLUMNS; column++) {
        const player = board[row * COLUMNS + column];
        if (isPlayer(player) && hasWon(board, row, column, player)) return player;
      }
    }
    return board.every(cell => cell !== 0) ? 3 : 0;
  }

  export const rules: ArcadeCoreContracts.DeterministicGame<Board, DropAction, PlayerView> = {
    id: 'connect',
    initialState: () => Array<Cell>(ROWS * COLUMNS).fill(0),
    isValidState: isBoard,
    apply: (board, actor, action) => {
      if (!action || typeof action !== 'object') return null;
      if (boardWinner(board) !== 0) return null;
      const result = drop(board, actor, action.column);
      return result ? result.board : null;
    },
    view: (board, actor) => {
      if (!isPlayer(actor) || !isBoard(board)) return null;
      return { board: board.slice(), legalColumns: legalColumns(board), winner: boardWinner(board) };
    }
  };

}
