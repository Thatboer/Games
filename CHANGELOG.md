# Boer Arcade changelog

## 4.0 development

### Games and graphics

- Retained the 15 main games and eight party variants, with larger 3D play areas and 2D alternatives.
- Improved lighting, configurable shadows, materials, framing and camera transitions. Added original chess and fleet meshes, improved card faces, piece movement, card deal and discard animations, and optional result particles.
- Added automatic quality selection based on render submission timing, released instanced graphics resources, and reduced hidden-tab rendering.
- Added optional synthesized ambient music, move and result sounds, and a shared fullscreen control.
- Added 12 offline games across puzzles, boards, and table sports. Bowling, Pool Practice, Air Hockey, Table Tennis and Foosball use local arcade rules.

### Parties and personalization

- Added a connected arcade and lounge, cabinets, doorways, seating, room styles, coordinated avatar movement, and keyboard and touch controls.
- Added wardrobe and room presets with previews, saved slots, color and clothing options, and host-owned room customization.
- Hardened reconnect, actor checks, duplicate actions, and private game state. Added public Classic and Connect Four spectator boards and compact match status.
- Added eight earnable equipment categories, server pricing, ownership checks, reset items, inventory filters, free daily coin claims, progression tiers, and more achievements.

### Social and competitive

- Added opt-in activity and private party invitations, blocking, private structured reports, and leaderboard opt-in.
- Added separate casual matchmaking, widening ranked skill bands, repeat-opponent rating limits, finished-match replay, and consent-based unrated rematches.
- Fixed a race that could leave a search queued after closing matchmaking.

### Computer opponents and platform

- Improved search and tactical evaluation for Connect Four, Chess, Checkers and Ultimate, and added Expert strategy opponents. Improved UNO and party decisions and Battleship's public-information shot selection.
- Moved heavier public-board decisions to a cancellable worker with a synchronous fallback.
- Added an installable PWA, scope-versioned public caching, compatible offline play, and an update flow that protects other game tabs.

### Verification

- Added fresh-schema and legacy-upgrade PostgreSQL coverage for RPC roles, wallet transactions, cosmetics, social privacy, matchmaking and replays.
- Added unit and browser coverage for 3D, media, offline play, viewport fit, party reconnect, movement, spectator isolation, cosmetics, AI and the added games.
- See [FINAL_REPORT.md](FINAL_REPORT.md) for verified checkpoints, artifacts, limitations, and remaining work.

## 4.0 typed-core development

- Added shared typed rule modules for Connect Four, Classic Tic-Tac-Toe, Gomoku, Reversi and Ultimate Tic-Tac-Toe, with one generated static browser/worker script.
- Routed the existing engine adapter through the typed rules without changing the multiplayer board format.
- Reject malformed Connect Four boards with floating pieces at the player-view boundary.
- Added tests for gravity, legal columns, invalid input, win directions and state compatibility.

## 3.5 release candidate
- New local puzzles and table sports, upgraded 3D scenes, lighting and materials.
- Improved AI and Expert difficulty; updated casual XP and achievements.
- Free local avatar and room customization; improved app shell, audio, mobile layouts and party admission.
- Existing production account UI and database schema retained. New database-dependent features deferred to 4.0.
- Release gated on full compatibility CI.
