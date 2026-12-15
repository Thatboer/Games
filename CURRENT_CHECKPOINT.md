# Claude rebuild checkpoint

- Branch: claude-arcade-rebuild
- Base: 254de61, built on the verified 4.0 development commit a0ce225
- The typed Connect Four and Classic Tic-Tac-Toe implementations are locally verified and ready for the draft branch.
- Current implementation: strict typed deterministic game contract, used by Connect Four and Classic Tic-Tac-Toe
- Verified checklist progress: Connect Four vertical slice, Classic Tic-Tac-Toe migration and feature/architecture matrix completed. Remaining checklist stays open.
- Current product registries: 15 main games, eight party variants, 12 additional local games.

## Implementation in this checkpoint
- Added src/core/contracts.ts, src/core/connect-four.ts, src/core/classic.ts and generated arcade-connect-four.js.
- Connected typed rules to the existing Connect Four and Classic Tic-Tac-Toe engine adapters and player-view validation.
- Loaded the generated core in the browser and AI worker.
- Preserved existing serialized state formats, including the 42-cell Connect Four board.
- Added ten focused Connect Four and three Classic Tic-Tac-Toe rule/adapter/contract tests, plus browser adapter assertions and solo-worker checks for both games.
- Added feature, architecture, test, performance and security reports plus dependency/migration/deployment/rollback notices. Captured homepage, 2D and 3D Connect Four, and connected-lounge screenshots in rebuild-evidence/.

## Verification
- npm test: 174 passed, 0 failed. Includes strict typecheck.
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
4. Continue remaining main game migrations one at a time, preserving current browser contracts.
5. Update this checkpoint with commit and test evidence. Keep all production services untouched.
