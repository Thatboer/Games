/** Strict, immutable Ultimate Tic-Tac-Toe rules using nine classic boards. */
namespace UltimateCore {
  export type Player = ArcadeCoreContracts.PlayerId;
  export type Cell = ClassicCore.Cell;
  export type Board = ClassicCore.Board;

  export interface State {
    readonly boards: readonly Board[];
    readonly claims: readonly (Player | 0 | 3)[];
    readonly target: number;
  }
  export interface Action { readonly board: number; readonly cell: number; }
  export interface PlayerView {
    readonly boards: readonly Board[];
    readonly claims: readonly (Player | 0 | 3)[];
    readonly target: number;
    readonly legalActions: readonly Action[];
    readonly winner: Player | 0 | 3;
  }

  const LINES: ReadonlyArray<readonly [number, number, number]> = [
    [0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]
  ];

  export function outcome(claims: State['claims']): Player | 0 | 3 {
    if (!Array.isArray(claims) || claims.length !== 9) return 0;
    for (const [a,b,c] of LINES) {
      const player = claims[a];
      if ((player === 1 || player === 2) && claims[b] === player && claims[c] === player) return player;
    }
    return claims.every(claim => claim !== 0) ? 3 : 0;
  }

  export function isValidState(value: unknown): value is State {
    if (!value || typeof value !== 'object') return false;
    const state = value as State;
    if (!Array.isArray(state.boards) || state.boards.length !== 9 ||
        !Array.isArray(state.claims) || state.claims.length !== 9 ||
        !Number.isInteger(state.target) || state.target < -1 || state.target > 8 ||
        !state.boards.every((board, index) => ClassicCore.isBoard(board) &&
          state.claims[index] === ClassicCore.winner(board)) ||
        !state.claims.every(claim => claim === 0 || claim === 1 || claim === 2 || claim === 3)) return false;
    return state.target === -1 || state.claims[state.target] === 0;
  }

  export function apply(state: State, player: Player, action: Action): State | null {
    if (!isValidState(state) || (player !== 1 && player !== 2) || outcome(state.claims) !== 0 ||
        !action || typeof action !== 'object' || !Number.isInteger(action.board) ||
        action.board < 0 || action.board > 8 || !Number.isInteger(action.cell) ||
        action.cell < 0 || action.cell > 8 || state.claims[action.board] !== 0 ||
        state.target !== -1 && state.target !== action.board) return null;
    const board = ClassicCore.apply(state.boards[action.board], player, {cell: action.cell});
    if (!board) return null;
    const boards = state.boards.map((old, index) => index === action.board ? board : old.slice());
    const claims = state.claims.slice() as (Player | 0 | 3)[];
    claims[action.board] = ClassicCore.winner(board);
    return {boards, claims, target: claims[action.cell] === 0 ? action.cell : -1};
  }

  export function legalActions(state: State, player: Player): Action[] {
    if (!isValidState(state) || (player !== 1 && player !== 2) || outcome(state.claims) !== 0) return [];
    const boards = state.target === -1 ? state.claims.map((claim, index) => claim === 0 ? index : -1).filter(index => index >= 0) : [state.target];
    return boards.flatMap(board => state.boards[board].flatMap((cell, index) =>
      cell === 0 ? [{board, cell: index}] : []));
  }

  export const rules: ArcadeCoreContracts.DeterministicGame<State, Action, PlayerView> = {
    id: 'ultimate',
    initialState: () => ({boards: Array.from({length: 9}, () => ClassicCore.rules.initialState()), claims: Array(9).fill(0), target: -1}),
    isValidState,
    apply,
    view: (state, actor) => isValidState(state) && (actor === 1 || actor === 2) ? {
      boards: state.boards.map(board => board.slice()),
      claims: state.claims.slice(),
      target: state.target,
      legalActions: legalActions(state, actor),
      winner: outcome(state.claims)
    } : null
  };
}
