# Rebuild roadmap
Check only with linked evidence. Existing ROADMAP.md remains the detailed 237-item reference; map every requirement to this phased plan. No blanket completion claims.

## Phase 0: baseline
- [ ] Verify Git branch, working tree and source inventory; compare production and development.
- [ ] Run existing unit, browser, WebGL, offline, isolated SQL and dependency checks; record baseline and limitations.
- [x] Build feature/mode/rule matrix, architecture decision and benchmark plan.
- [ ] Evaluate candidate open-source dependencies and licenses.

## Phase 1: working core and main games
- [x] Define a strict typed deterministic engine/state/action/player-view contract and compatibility adapters for Connect Four, Classic Tic-Tac-Toe, Gomoku, Reversi, Ultimate Tic-Tac-Toe, Dots & Boxes and Checkers; remaining games still need migration.
- [x] Verify the existing cancellable AI worker uses generated typed cores for Connect Four, Classic Tic-Tac-Toe, Gomoku, Reversi, Ultimate Tic-Tac-Toe, Dots & Boxes and Checkers; renderer and input interfaces remain in the current runtime.
- [x] Complete typed rule migrations for Connect Four, Classic Tic-Tac-Toe, Gomoku, Reversi, Ultimate Tic-Tac-Toe, Dots & Boxes and Checkers, with browser, AI worker, 2D/3D and network regression.
- [ ] Migrate remaining 8 main games individually; retain rule and hidden-view tests.
- [ ] Upgrade original visual system, library, settings, loading and results with responsive accessible gameplay.
- [ ] Validate all main game difficulties, legal actions, performance and fallback.

## Phase 2: multiplayer and expanded library
- [ ] Preserve all eight existing party variants, private lobbies, reconnection and host trust boundaries.
- [ ] Validate message/actor/sequence/state, privacy and multiple simultaneous matches.
- [ ] Preserve and improve all 12 additional local games; assess multiplayer and physics per game.
- [ ] Build game-specific 3D scenes and animations, asset licenses, audio and reduced-motion support.

## Phase 3: immersive world and customization
- [ ] Implement connected optional rooms, cameras, avatars, movement, collisions, cabinet/table interactions, spectating.
- [ ] Preserve wardrobe, room presets, owner permissions and synchronized cosmetic presentation.
- [ ] Improve loading, quality presets, resource cleanup and mobile controls.

## Phase 4: accounts, progression, social and competition
- [ ] Preserve existing account contracts, guest play, saved records and cosmetic data.
- [ ] Verify additive migration in disposable database, rollback, RLS, grants, currency atomicity and request budgets.
- [ ] Improve profiles, private friends/invites, privacy, blocking/reporting and moderation.
- [ ] Verify trusted competitive ranking, history/replays, matchmaking, rematches and private tournaments; defer unsupported server authority.

## Phase 5: release candidate
- [ ] Complete original ROADMAP.md mapping and feature parity tests.
- [ ] Pass unit, reference, integration, browser, WebGL, PWA, isolated database, security and accessibility checks.
- [ ] Capture and review screenshots; compare performance against baseline; document live/physical device limitations.
- [ ] Complete dependency license/security audits and migration/deployment/rollback instructions.
- [ ] Open separate draft PR, document exact tests and blockers, request release review. No production merge or deploy.
