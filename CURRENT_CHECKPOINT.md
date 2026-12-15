# Claude rebuild checkpoint

- Branch: claude-arcade-rebuild
- Base: 254de61, built on the verified 4.0 development commit a0ce225
- Connect Four, Classic Tic-Tac-Toe, Gomoku, Reversi, Ultimate Tic-Tac-Toe, Dots & Boxes and Checkers are locally verified on the typed-core branch.
- Current implementation: strict typed deterministic game contract, used by Connect Four, Classic Tic-Tac-Toe, Gomoku, Reversi, Ultimate Tic-Tac-Toe, Dots & Boxes and Checkers
- Verified checklist progress: Seven typed game migrations and feature/architecture matrix completed. Remaining checklist stays open.
- Current product registries: 15 main games, eight party variants, 12 additional local games.

## Implementation in this checkpoint
- Added src/core/contracts.ts, src/core/connect-four.ts, src/core/classic.ts, src/core/gomoku.ts, src/core/reversi.ts, src/core/ultimate.ts, src/core/dots.ts, src/core/checkers.ts and generated arcade-connect-four.js.
- Connected typed rules to the existing Connect Four, Classic Tic-Tac-Toe, Gomoku, Reversi, Ultimate Tic-Tac-Toe, Dots & Boxes and Checkers engine adapters and player-view validation.
- Loaded the generated core in the browser and AI worker.
- Preserved existing serialized state formats, including the 42-cell Connect Four board.
- Added ten focused Connect Four, three Classic Tic-Tac-Toe, three Gomoku, three Reversi and three Ultimate Tic-Tac-Toe rule/adapter/contract tests, plus browser adapter assertions and solo-worker checks for all seven games.
- Added feature, architecture, test, performance and security reports plus dependency/migration/deployment/rollback notices. Captured homepage, 2D and 3D Connect Four, and connected-lounge screenshots in rebuild-evidence/.

## Verification
- npm test: 188 passed, 0 failed. Includes strict typecheck.
- npm run test:browser: passed all scripts. Chromium software WebGL. Mock party transport and account RPCs.
- npm audit --audit-level=low: zero vulnerabilities.
- npm run benchmark: passed on Node 24.24.0, Linux x64. Measurements are in PERFORMANCE_REPORT.md.
- No live Supabase, production database, cross-network play or physical device was tested.

## Remote review state
- Branch is published at https://github.com/Thatboer/Games/tree/claude-arcade-rebuild.
- Draft PR #4 targets main. It remains unmerged and undeployed.
- GitHub Actions has not started a PR run yet. Local checks above passed.

## Exact next tasks
1. Review typed module edge cases and generated output, then inspect the staged diff.
2. Add deterministic Connect Four AI tests for each difficulty and verify the worker returns only legal columns.
3. Continue source review on party transport identity, room admission, reconnect and private-state boundaries.
4. Continue the remaining 8 main game migrations one at a time, preserving current browser contracts.
5. Update this checkpoint with commit and test evidence. Keep all production services untouched.

## Visual polish checkpoint
- Added a focused CSS pass in `arcade-redesign.css` for clearer borders and muted text, subtle separation on the homepage panels, visible keyboard focus on navigation, filters, game cards and solo-game cards, consistent full-height game tiles, and spacing refinements on mobile. The existing black and Electric Violet theme, labels, logo, game art and gameplay behavior remain intact.
- Browser review screenshots saved at `rebuild-evidence/home-desktop-polished.svg` and `rebuild-evidence/home-mobile-polished.svg`.
- `npm run test:browser`: passed all scripts, including 15 main game launches at 8 viewport sizes, party transport mocks, 3D WebGL and fallback, PWA/offline, and 12 solo games.
- `npm test`: 188 passed, 0 failed. Initial browser run caught an incompatibility when filters were made horizontally scrollable. Reverted that behavior to preserve the existing wrapped, fully visible mobile filters, then reran successfully.
- The visual pass is committed to the development branch and included in draft PR #4. The branch remains unmerged and undeployed.

## Dots & Boxes typed-core checkpoint
- Added immutable edge/box/score/turn rules for the existing 4×4 board. The adapter retains the legacy horizontal/vertical edge arrays, box ownership, score fields and action shape. Completing a box keeps the same player active, and full-board outcomes follow the existing score rules.
- Added five tests for initial legal edges, invalid actions and input immutability, box scoring/extra turns, a full randomized-order board completion, and legacy adapter compatibility.
- Added browser adapter and solo AI worker checks. Updated generated browser bundle and migration documentation.
- Verification at this checkpoint: `npm test` 188 passed, 0 failed. Full browser suite passed all scripts, including Dots & Boxes in the solo AI worker.

## Checkers typed-core checkpoint
- Added immutable English draughts rules while preserving the legacy 64-cell board, signed king representation, forced capture rules, multi-jump chain, 80-quiet-move draw and threefold repetition.
- Added six rule/adapter tests for opening move generation, mandatory capture, multi-jumps, promotion/win, quiet draw, repetition and legacy adapter compatibility.
- Added explicit browser adapter and solo AI-worker checks.
- `npm test`: 195 passed, 0 failed. `npm run test:browser`: passed all scripts, including 15 games at eight viewport sizes, party transport, 3D/fallback, PWA/offline and 12 solo games.
- `npm audit --audit-level=low`: zero vulnerabilities.
