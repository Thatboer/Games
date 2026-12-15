/** Strict, immutable Gomoku rules for the existing 15×15 board. */
namespace GomokuCore {
  export type Player = ArcadeCoreContracts.PlayerId;
  export type Cell = 0 | Player;
  export type Board = readonly Cell[];
  export interface Action { readonly cell: number; }
  export interface PlayerView {
    readonly board: Board;
    readonly legalCells: readonly number[];
    readonly winner: Player | 0 | 3;
  }

  const SIZE = 15;
  const DIRECTIONS: ReadonlyArray<readonly [number, number]> = [
    [0, 1], [1, 0], [1, 1], [1, -1]
  ];

  export function isBoard(value: unknown): value is Board {
    return Array.isArray(value) && value.length === SIZE * SIZE &&
      value.every(cell => cell === 0 || cell === 1 || cell === 2);
  }

  export function hasWon(board: Board, cell: number, player: Player): boolean {
    if (!isBoard(board) || (player !== 1 && player !== 2) || !Number.isInteger(cell) ||
        cell < 0 || cell >= SIZE * SIZE || board[cell] !== player) return false;
    const row = Math.floor(cell / SIZE), column = cell % SIZE;
    return DIRECTIONS.some(([dr, dc]) => {
      let count = 1;
      for (const sign of [-1, 1]) {
        let r = row + dr * sign, c = column + dc * sign;
        while (r >= 0 && r < SIZE && c >= 0 && c < SIZE && board[r * SIZE + c] === player) {
          count++;
          r += dr * sign;
          c += dc * sign;
        }
      }
      return count >= 5;
    });
  }

  export function winner(board: Board): Player | 0 | 3 {
    if (!isBoard(board)) return 0;
    for (let cell = 0; cell < board.length; cell++) {
      const player = board[cell];
      if ((player === 1 || player === 2) && hasWon(board, cell, player)) return player;
    }
    return board.every(cell => cell !== 0) ? 3 : 0;
  }

  export function apply(board: Board, player: Player, action: Action): Cell[] | null {
    if (!isBoard(board) || (player !== 1 && player !== 2) || winner(board) !== 0 ||
        !action || typeof action !== 'object' || !Number.isInteger(action.cell) ||
        action.cell < 0 || action.cell >= SIZE * SIZE || board[action.cell] !== 0) return null;
    const next = board.slice() as Cell[];
    next[action.cell] = player;
    return next;
  }

  export const rules: ArcadeCoreContracts.DeterministicGame<Board, Action, PlayerView> = {
    id: 'gomoku',
    initialState: () => Array<Cell>(SIZE * SIZE).fill(0),
    isValidState: isBoard,
    apply,
    view: board => isBoard(board) ? {
      board: board.slice(),
      legalCells: board.map((cell, index) => cell === 0 ? index : -1).filter(index => index >= 0),
      winner: winner(board)
    } : null
  };
}
