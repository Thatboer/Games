/** Strict, immutable Reversi rules for the existing 8×8 board. */
namespace ReversiCore {
  export type Player = ArcadeCoreContracts.PlayerId;
  export type Cell = 0 | Player;
  export type Board = readonly Cell[];
  export interface Action { readonly cell: number; }
  export interface PlayerView {
    readonly board: Board;
    readonly legalCells: readonly number[];
    readonly winner: Player | 0 | 3;
  }

  const DIRECTIONS: ReadonlyArray<readonly [number, number]> = [
    [-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]
  ];
  const other = (player: Player): Player => player === 1 ? 2 : 1;

  export function isBoard(value: unknown): value is Board {
    return Array.isArray(value) && value.length === 64 &&
      value.every(cell => cell === 0 || cell === 1 || cell === 2);
  }

  export function flips(board: Board, cell: number, player: Player): number[] {
    if (!isBoard(board) || (player !== 1 && player !== 2) || !Number.isInteger(cell) ||
        cell < 0 || cell >= 64 || board[cell] !== 0) return [];
    const row = Math.floor(cell / 8), column = cell % 8, result: number[] = [];
    for (const [dr, dc] of DIRECTIONS) {
      const line: number[] = [];
      let r = row + dr, c = column + dc;
      while (r >= 0 && r < 8 && c >= 0 && c < 8 && board[r * 8 + c] === other(player)) {
        line.push(r * 8 + c);
        r += dr;
        c += dc;
      }
      if (line.length && r >= 0 && r < 8 && c >= 0 && c < 8 && board[r * 8 + c] === player)
        result.push(...line);
    }
    return result;
  }

  export function legalCells(board: Board, player: Player): number[] {
    if (!isBoard(board) || (player !== 1 && player !== 2)) return [];
    return board.flatMap((cell, index) => cell === 0 && flips(board, index, player).length ? [index] : []);
  }

  export function winner(board: Board): Player | 0 | 3 {
    if (!isBoard(board)) return 0;
    if (legalCells(board, 1).length || legalCells(board, 2).length) return 0;
    const one = board.filter(cell => cell === 1).length;
    const two = board.filter(cell => cell === 2).length;
    return one === two ? 3 : one > two ? 1 : 2;
  }

  export function apply(board: Board, player: Player, action: Action): Cell[] | null {
    if (!isBoard(board) || (player !== 1 && player !== 2) || winner(board) !== 0 ||
        !action || typeof action !== 'object' || !Number.isInteger(action.cell)) return null;
    const captured = flips(board, action.cell, player);
    if (!captured.length) return null;
    const next = board.slice() as Cell[];
    next[action.cell] = player;
    for (const cell of captured) next[cell] = player;
    return next;
  }

  export const rules: ArcadeCoreContracts.DeterministicGame<Board, Action, PlayerView> = {
    id: 'reversi',
    initialState: () => {
      const board = Array<Cell>(64).fill(0);
      board[27] = board[36] = 2;
      board[28] = board[35] = 1;
      return board;
    },
    isValidState: isBoard,
    apply,
    view: (board, actor) => isBoard(board) && (actor === 1 || actor === 2) ? {
      board: board.slice(),
      legalCells: legalCells(board, actor),
      winner: winner(board)
    } : null
  };
}
