/** Strict English draughts rules, matching the legacy 8×8 compact state. */
namespace CheckersCore {
  export type Player = ArcadeCoreContracts.PlayerId;
  export type Piece = 0 | 1 | 2 | -1 | -2;
  export interface State {
    readonly board: readonly Piece[];
    readonly turn: Player;
    readonly chain: number;
    readonly quiet: number;
    readonly positions: Readonly<Record<string, number>>;
    readonly winner: Player | 0 | 3;
  }
  export interface Action { readonly from: number; readonly to: number; }
  export type PlayerView = State;

  const other = (player: Player): Player => player === 1 ? 2 : 1;
  const key = (board: readonly Piece[], turn: Player): string => board.join(',') + '|' + turn;

  export function isBoard(value: unknown): value is readonly Piece[] {
    return Array.isArray(value) && value.length === 64 && value.every((piece, cell) =>
      (piece === 0 || piece === 1 || piece === 2 || piece === -1 || piece === -2) &&
      (piece === 0 || (Math.floor(cell / 8) + cell % 8) % 2 === 1));
  }

  export function legalMoves(board: readonly Piece[], player: Player, from = -1): Action[] {
    if (!isBoard(board) || (player !== 1 && player !== 2) ||
        !Number.isInteger(from) || from < -1 || from >= 64) return [];
    const captures: Action[] = [], regular: Action[] = [];
    for (let cell = 0; cell < 64; cell++) {
      if ((from !== -1 && from !== cell) || Math.abs(board[cell]) !== player) continue;
      const row = Math.floor(cell / 8), column = cell % 8;
      for (const dr of [-1, 1]) for (const dc of [-1, 1]) {
        const middleRow = row + dr, middleColumn = column + dc;
        if (middleRow < 0 || middleRow > 7 || middleColumn < 0 || middleColumn > 7) continue;
        const middle = middleRow * 8 + middleColumn;
        const endRow = row + 2 * dr, endColumn = column + 2 * dc;
        const forward = board[cell] < 0 || (player === 1 ? dr === -1 : dr === 1);
        if (!forward) continue;
        if (endRow >= 0 && endRow < 8 && endColumn >= 0 && endColumn < 8) {
          const landing = endRow * 8 + endColumn;
          if (Math.abs(board[middle]) === other(player) && !board[landing])
            captures.push({from:cell,to:landing});
        }
        if (!board[middle]) regular.push({from:cell,to:middle});
      }
    }
    return captures.length ? captures : from !== -1 ? [] : regular;
  }

  function currentResult(board: readonly Piece[], turn: Player, chain: number, quiet: number,
                         positions: Readonly<Record<string, number>>): Player | 0 | 3 {
    if (!legalMoves(board, turn, chain).length) return other(turn);
    if (chain !== -1) return 0;
    if (quiet >= 80 || (positions[key(board, turn)] || 0) >= 3) return 3;
    return 0;
  }

  export function isValidState(value: unknown): value is State {
    if (!value || typeof value !== 'object') return false;
    const state = value as State;
    if (!isBoard(state.board) || (state.turn !== 1 && state.turn !== 2) ||
        !Number.isInteger(state.chain) || state.chain < -1 || state.chain >= 64 ||
        (state.chain !== -1 && Math.abs(state.board[state.chain]) !== state.turn) ||
        !Number.isInteger(state.quiet) || state.quiet < 0 || state.quiet > 80 ||
        !state.positions || typeof state.positions !== 'object' || Array.isArray(state.positions) ||
        Object.keys(state.positions).length > 1000 ||
        Object.entries(state.positions).some(([position, count]) => position.length > 140 ||
          !Number.isInteger(count) || count < 1 || count > 3) ||
        !Number.isInteger(state.winner) || ![0,1,2,3].includes(state.winner)) return false;
    if (state.chain === -1 && !state.positions[key(state.board, state.turn)]) return false;
    return state.winner === currentResult(state.board, state.turn, state.chain, state.quiet, state.positions);
  }

  export function apply(state: Readonly<State>, player: Player, action: Action): State | null {
    if (!isValidState(state) || state.winner || player !== state.turn ||
        !action || typeof action !== 'object' || !Number.isInteger(action.from) ||
        !Number.isInteger(action.to) || action.from < 0 || action.from >= 64 || action.to < 0 || action.to >= 64)
      return null;
    const move = legalMoves(state.board, player, state.chain).find(candidate =>
      candidate.from === action.from && candidate.to === action.to);
    if (!move) return null;
    const board = state.board.slice() as Piece[];
    const piece = board[move.from];
    board[move.from] = 0;
    board[move.to] = piece;
    const captured = Math.abs(Math.floor(move.to / 8) - Math.floor(move.from / 8)) === 2;
    if (captured) board[(move.from + move.to) / 2] = 0;
    const promoted = piece > 0 && (player === 1 ? move.to < 8 : move.to >= 56);
    if (promoted) board[move.to] = -player as Piece;
    const continuation = captured && !promoted && legalMoves(board, player, move.to).length > 0;
    const chain = continuation ? move.to : -1;
    const turn = continuation ? player : other(player);
    const quiet = captured || piece > 0 ? 0 : state.quiet + 1;
    const positions: Record<string, number> = {...state.positions};
    if (!continuation) {
      const position = key(board, turn);
      positions[position] = Math.min(3, (positions[position] || 0) + 1);
    }
    const winner = continuation ? 0 : currentResult(board, turn, chain, quiet, positions);
    return {board, turn, chain, quiet, positions, winner};
  }

  export const rules: ArcadeCoreContracts.DeterministicGame<State, Action, PlayerView> = {
    id: 'checkers',
    initialState: () => {
      const board = Array<Piece>(64).fill(0);
      for (let cell = 0; cell < 64; cell++) {
        const row = Math.floor(cell / 8);
        if ((row + cell % 8) % 2 === 1) board[cell] = row < 3 ? 2 : row >= 5 ? 1 : 0;
      }
      return {board, turn:1, chain:-1, quiet:0, positions:{[key(board,1)]:1}, winner:0};
    },
    isValidState,
    apply,
    view: (state, actor) => isValidState(state) && (actor === 1 || actor === 2) ? {
      board: state.board.slice(), turn:state.turn, chain:state.chain, quiet:state.quiet,
      positions:{...state.positions}, winner:state.winner
    } : null
  };
}
