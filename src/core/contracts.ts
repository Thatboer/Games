/** Shared contracts for incremental typed game-engine migrations. */
namespace ArcadeCoreContracts {
  export type PlayerId = 1 | 2;

  export interface DeterministicGame<State, Action, PlayerView> {
    readonly id: string;
    initialState(): State;
    isValidState(value: unknown): value is State;
    apply(state: Readonly<State>, actor: PlayerId, action: Action): State | null;
    view(state: Readonly<State>, actor: PlayerId): PlayerView | null;
  }
}
