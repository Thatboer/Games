# Boer Arcade feature matrix

This matrix describes the current rebuild base and verified implementation slices. Counts come from the code registries.

| Feature area | Current inventory | Main source | Verification | Compatibility commitment |
| --- | --- | --- | --- | --- |
| Core games | 15 games: Classic and Ultimate Tic-Tac-Toe, Connect Four, Chess, Checkers, Battleship, UNO, Gomoku, Reversi, Dots & Boxes, Pong, Snake Duel, Draw & Guess, Mini Golf, Reaction Duel | arcade-engine.js | Core rules, randomized reference tests, UI/browser suites | Preserve state shape and legal moves while migrating per game |
| Party rules | Eight variants: Reaction Rush, Mini Golf Party, Draw & Guess Party, Snake Arena, Pong Doubles, Memory Match, Trivia Sprint, Rock Paper Scissors | party-games.js, party-lobby.js, arcade-party.js | Party unit tests, six-tab mock transport browser test | Preserve host, actor, seat, reconnect and private-state contracts |
| Local collection | 12 games: 2048, Sudoku, Word Guess, Mahjong Solitaire, Draw Dominoes, Ludo, Backgammon, Bowling, Pool Practice, Air Hockey, Table Tennis, Foosball | arcade-puzzles.js | Puzzle unit and browser suites | Preserve offline-compatible solo play |
| AI | Difficulty-based computer opponents, with selected search moved to a worker | arcade-bots.js, arcade-bot-worker.js | Engine and worker browser tests, benchmark | Workers receive only public game state |
| Rendering | DOM/canvas 2D plus optional Three.js scenes and 2D fallback | arcade-ui.js, arcade-3d.js | Software WebGL at four 3D viewports | Game rules stay renderer-independent |
| Accounts and profile | Guest mode, Supabase sign-in, local profile and preferences | arcade-auth.js, arcade-profile.js, auth-config.js | Mock authentication and profile tests | Preserve guest play and existing local storage keys |
| Social and competition | Friends, private invites, cosmetics, profile, casual/ranked RPC flows | arcade-social.js, arcade-social.sql | Mock RPC and isolated PostgreSQL CI evidence | Never trust peer results for ranked scoring; never use production DB in development |
| PWA | Manifest, public shell caching, offline play and update handling | manifest.webmanifest, arcade-pwa.js, arcade-sw.js | PWA browser tests | Never cache tokens or private account/API responses |
| Typed core migrations | Shared strict TypeScript deterministic-game contract, Connect Four, Classic Tic-Tac-Toe, Gomoku, Reversi and Ultimate Tic-Tac-Toe rules, generated browser/worker script, adapters into existing state/action APIs | src/core/connect-four.ts, arcade-connect-four.js, arcade-engine.js | Twenty-two focused rule/adapter/contract tests, browser adapter and solo-worker assertions | Preserve each game’s legacy state, turn, winner and revision fields |
