/** Immutable rules for a 4 by 4 Dots & Boxes board. */
namespace DotsCore {
  export type Player = ArcadeCoreContracts.PlayerId;
  export type Edge = 0 | Player;
  export type Owner = 0 | Player;
  export interface State {
    readonly horizontal: readonly Edge[];
    readonly vertical: readonly Edge[];
    readonly boxes: readonly Owner[];
    readonly score: readonly [number, number];
    readonly turn: Player;
    readonly winner: Player | 0 | 3;
  }
  export interface Action { readonly axis: 'h' | 'v'; readonly edge: number; }
  export type PlayerView = State;

  const other = (player: Player): Player => player === 1 ? 2 : 1;

  export function isValidState(value: unknown): value is State {
    if (!value || typeof value !== 'object') return false;
    const state = value as State;
    if (!Array.isArray(state.horizontal) || state.horizontal.length !== 20 ||
        !state.horizontal.every(edge => edge === 0 || edge === 1 || edge === 2) ||
        !Array.isArray(state.vertical) || state.vertical.length !== 20 ||
        !state.vertical.every(edge => edge === 0 || edge === 1 || edge === 2) ||
        !Array.isArray(state.boxes) || state.boxes.length !== 16 ||
        !state.boxes.every(owner => owner === 0 || owner === 1 || owner === 2) ||
        !Array.isArray(state.score) || state.score.length !== 2 ||
        !Number.isInteger(state.turn) || (state.turn !== 1 && state.turn !== 2) ||
        !Number.isInteger(state.winner) || ![0, 1, 2, 3].includes(state.winner)) return false;
    let one = 0, two = 0;
    for (let row = 0; row < 4; row++) for (let column = 0; column < 4; column++) {
      const box = row * 4 + column;
      const complete = state.horizontal[row * 4 + column] !== 0 &&
        state.horizontal[(row + 1) * 4 + column] !== 0 &&
        state.vertical[row * 5 + column] !== 0 && state.vertical[row * 5 + column + 1] !== 0;
      if (complete !== (state.boxes[box] !== 0)) return false;
      if (state.boxes[box] === 1) one++; else if (state.boxes[box] === 2) two++;
    }
    if (state.score[0] !== one || state.score[1] !== two) return false;
    const full = state.boxes.every(Boolean);
    const outcome = one === two ? 3 : one > two ? 1 : 2;
    return full ? state.winner === outcome : state.winner === 0;
  }

  export function legalEdges(state: State): Action[] {
    if (!isValidState(state) || state.winner) return [];
    return [
      ...state.horizontal.flatMap((owner, edge) => owner ? [] : [{axis: 'h' as const, edge}]),
      ...state.vertical.flatMap((owner, edge) => owner ? [] : [{axis: 'v' as const, edge}])
    ];
  }

  export function apply(state: Readonly<State>, actor: Player, action: Action): State | null {
    if (!isValidState(state) || state.winner || (actor !== 1 && actor !== 2) ||
        state.turn !== actor || !action || typeof action !== 'object' ||
        (action.axis !== 'h' && action.axis !== 'v') || !Number.isInteger(action.edge) ||
        action.edge < 0 || action.edge >= 20 ||
        (action.axis === 'h' ? state.horizontal[action.edge] : state.vertical[action.edge])) return null;
    const horizontal = state.horizontal.slice() as Edge[];
    const vertical = state.vertical.slice() as Edge[];
    const boxes = state.boxes.slice() as Owner[];
    const score: [number, number] = [state.score[0], state.score[1]];
    (action.axis === 'h' ? horizontal : vertical)[action.edge] = actor;
    let gained = 0;
    for (let row = 0; row < 4; row++) for (let column = 0; column < 4; column++) {
      const box = row * 4 + column;
      if (!boxes[box] && horizontal[row * 4 + column] && horizontal[(row + 1) * 4 + column] &&
          vertical[row * 5 + column] && vertical[row * 5 + column + 1]) {
        boxes[box] = actor;
        score[actor - 1]++;
        gained++;
      }
    }
    const full = boxes.every(Boolean);
    const winner = full ? score[0] === score[1] ? 3 : score[0] > score[1] ? 1 : 2 : 0;
    return {horizontal, vertical, boxes, score, turn: gained ? actor : other(actor), winner};
  }

  export const rules: ArcadeCoreContracts.DeterministicGame<State, Action, PlayerView> = {
    id: 'dots',
    initialState: () => ({horizontal: Array(20).fill(0), vertical: Array(20).fill(0), boxes: Array(16).fill(0), score: [0, 0], turn: 1, winner: 0}),
    isValidState,
    apply,
    view: (state, actor) => isValidState(state) && (actor === 1 || actor === 2) ? {
      horizontal: state.horizontal.slice(), vertical: state.vertical.slice(), boxes: state.boxes.slice(),
      score: [state.score[0], state.score[1]], turn: state.turn, winner: state.winner
    } : null
  };
}
