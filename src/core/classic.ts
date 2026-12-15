/** Strict, immutable Tic-Tac-Toe rules for the classic 3×3 mode. */
namespace ClassicCore {
  export type Player = ArcadeCoreContracts.PlayerId;
  export type Cell = 0 | Player;
  export type Board = readonly Cell[];

  export interface Action { readonly cell: number; }
  export interface PlayerView {
    readonly board: Board;
    readonly legalCells: readonly number[];
    readonly winner: Player | 0 | 3;
  }

  const LINES: ReadonlyArray<readonly [number, number, number]> = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];

  export function isBoard(value: unknown): value is Board {
    return Array.isArray(value) && value.length === 9 &&
      value.every(cell => cell === 0 || cell === 1 || cell === 2);
  }

  export function winner(board: Board): Player | 0 | 3 {
    if (!isBoard(board)) return 0;
    for (const [a, b, c] of LINES) {
      if (board[a] !== 0 && board[a] === board[b] && board[b] === board[c]) return board[a];
    }
    return board.every(cell => cell !== 0) ? 3 : 0;
  }

  export function apply(board: Board, player: Player, action: Action): Cell[] | null {
    if (!isBoard(board) || (player !== 1 && player !== 2) || winner(board) !== 0 ||
        !action || typeof action !== 'object' || !Number.isInteger(action.cell) ||
        action.cell < 0 || action.cell >= 9 || board[action.cell] !== 0) return null;
    const next = board.slice() as Cell[];
    next[action.cell] = player;
    return next;
  }

  export const rules: ArcadeCoreContracts.DeterministicGame<Board, Action, PlayerView> = {
    id: 'classic',
    initialState: () => Array<Cell>(9).fill(0),
    isValidState: isBoard,
    apply,
    view: (board, _actor) => isBoard(board) ? {
      board: board.slice(),
      legalCells: board.map((cell, index) => cell === 0 ? index : -1).filter(index => index >= 0),
      winner: winner(board)
    } : null
  };
}
