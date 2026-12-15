# Boer Arcade 4.0 roadmap

Baseline: `e6e2f8e` on `arcade-3d`. Review through draft PR #2. Use free components and earned cosmetic currency. Test each change before checking it off. Keep credentials, production data, and deployment outside development.

Current checklist: **193/237 items marked complete (81.4%)**. The last recorded full unit, browser, software WebGL, isolated PostgreSQL and locked dependency checks passed at `a0c3123`. This percentage counts roadmap checkboxes, not overall release readiness.

## Phase 1 — Existing system audit

- [ ] Read the entire repository
- [x] Review previous development history
- [x] Verify all 15 main games
- [x] Verify all eight party variants
- [x] Verify existing 3D functionality
- [ ] Audit database architecture
- [ ] Audit authentication
- [x] Audit multiplayer networking
- [ ] Fix existing bugs
- [x] Establish performance benchmarks
- [x] Run all existing tests

## Phase 2 — Professional visual overhaul

- [ ] Redesign the homepage
- [x] Improve navigation
- [x] Improve game library cards
- [x] Improve typography and spacing
- [x] Improve mobile navigation
- [ ] Create consistent loading screens
- [x] Add smooth page transitions
- [x] Improve settings menus
- [x] Improve victory and defeat screens
- [ ] Remove inconsistent or unfinished visual elements
- [x] Eliminate unnecessary scrolling during gameplay
- [x] Maintain Electric Violet (#8F00FF) and premium black styling
- [x] Preserve Boer branding
- [x] Avoid emojis in the interface

## Phase 3 — Advanced 3D graphics

- [ ] Improve all 23 existing game experiences
- [x] Expand 3D gameplay to maximize available screen space on desktop, mobile portrait and landscape, including party games; keep essential controls compact, preserve board visibility and 2D fallback, and verify viewport fit without unnecessary scrolling
- [x] Improve lighting
- [x] Add configurable shadows
- [x] Improve material quality
- [x] Add original textures
- [x] Improve 3D chess models
- [x] Improve Battleship game models
- [x] Improve UNO card designs
- [x] Add animated card dealing
- [x] Add animated card placement
- [x] Add animated board pieces
- [x] Add smooth camera transitions
- [x] Add optional particle effects
- [x] Add victory animations
- [x] Add improved sound effects
- [x] Add optional ambient music
- [x] Preserve accessible 2D alternatives

## Phase 4 — Immersive multiplayer world

- [x] Expand the walkable arcade
- [x] Create multiple connected rooms
- [x] Add interactive doors
- [x] Add game cabinets
- [x] Add interactive seating
- [x] Add customizable game tables
- [x] Add lounge areas
- [x] Improve avatar movement
- [x] Add walking and sitting animations
- [x] Improve camera collision
- [x] Add avatar collision
- [x] Improve mobile movement controls
- [x] Add game invitations inside the lobby
- [x] Add smooth transitions into matches
- [x] Improve spectator experiences
- [x] Synchronize multiplayer interactions

## Phase 5 — Avatar customization

- [x] Create original customizable 3D avatars
- [x] Add hairstyle options
- [x] Add hats
- [x] Add shirts
- [x] Add trousers
- [x] Add shoes
- [x] Add accessories
- [x] Add clothing color customization
- [x] Add avatar previews
- [x] Add saved outfits
- [x] Synchronize equipped cosmetics
- [x] Create an avatar customization interface

## Phase 6 — Personalized arcade rooms

- [x] Allow customization of private arcade rooms
- [x] Add wall colors
- [x] Add flooring options
- [x] Add lighting customization
- [x] Add furniture placement
- [x] Add decorative items
- [x] Add custom game tables
- [x] Add room presets
- [x] Add room previews
- [x] Save room configurations
- [x] Synchronize configurations with invited players
- [x] Enforce room ownership permissions

## Phase 7 — Item shop and progression

- [x] Improve the existing cosmetic shop
- [x] Improve inventory management
- [x] Add cosmetic previews
- [x] Add avatar clothing
- [x] Add table finishes
- [x] Add board themes
- [x] Add card themes
- [x] Add room decorations
- [x] Add profile backgrounds
- [x] Add player titles
- [x] Add victory animations
- [x] Expand achievements
- [x] Expand player levels
- [x] Improve XP balancing
- [x] Add optional daily free rewards without missed-day penalties
- [x] Prevent currency duplication
- [x] Prevent unauthorized purchases

## Phase 8 — Social features

- [x] Improve player profiles
- [x] Improve friend lists
- [x] Add private friend invitations
- [x] Add online presence controls
- [x] Add private party invitations
- [x] Add privacy settings
- [x] Add blocking functionality
- [x] Add reporting functionality
- [x] Add moderation controls
- [ ] Protect personal information
- [x] Keep social interactions private by default

## Phase 9 — Competitive gameplay

- [x] Improve ranked matchmaking
- [x] Add casual matchmaking
- [x] Add skill-based ratings
- [ ] Add private tournaments
- [ ] Add tournament brackets
- [x] Add optional leaderboards
- [x] Add match history
- [x] Add game replay where practical
- [x] Add rematch options
- [ ] Prevent fraudulent match results
- [ ] Prevent ranking manipulation
- [x] Validate competitive results server-side

## Phase 10 — Advanced AI opponents

- [ ] Audit AI across all games
- [ ] Improve Easy
- [ ] Improve Medium
- [x] Improve Hard
- [x] Add Expert where appropriate
- [x] Improve chess AI
- [x] Improve checkers AI
- [x] Improve Ultimate Tic-Tac-Toe AI
- [x] Improve UNO AI
- [x] Improve Battleship AI
- [x] Improve Connect Four AI
- [x] Improve party game AI
- [x] Keep hidden player information out of bots
- [x] Benchmark AI response times
- [x] Move expensive calculations off the UI thread where appropriate

## Phase 11 — Additional games

- [x] Evaluate and implement Pool / Billiards
- [x] Evaluate and implement Air Hockey
- [x] Evaluate and implement Bowling
- [x] Evaluate and implement Table Tennis
- [x] Evaluate and implement Foosball
- [x] Evaluate and implement Dominoes
- [x] Evaluate and implement Backgammon
- [x] Evaluate and implement Ludo
- [x] Evaluate and implement Mahjong Solitaire
- [x] Evaluate and implement Word Guess
- [x] Evaluate and implement Sudoku
- [x] Evaluate and implement 2048

## Phase 12 — Multiplayer reliability

- [x] Audit connection handling
- [x] Improve reconnection
- [x] Handle host disconnections
- [x] Evaluate safe host migration
- [ ] Improve latency handling
- [x] Prevent duplicate actions
- [x] Prevent illegal actions
- [x] Prevent player impersonation
- [x] Prevent unauthorized room access
- [x] Validate all multiplayer messages
- [x] Test two through six players
- [x] Test simultaneous matches
- [x] Test spectators
- [x] Test unstable connections
- [x] Test private game-state isolation

## Multiplayer startup update

- Both duel and party pages load the pinned PeerJS 1.5.5 client from the repository, so startup no longer depends on jsDelivr. The bundled default includes STUN and TURN relay configuration.
- New duel invites use 12-character codes. Existing six-character and legacy 16-character hexadecimal duel codes remain accepted. Parties keep six-character codes and their separate seat-secret admission flow.
- Duel handshakes now time out after 15 seconds and show a recovery hint. Existing party reconnect, message-size and seat-secret handling remain in place.
- Verification on this update: 198 unit tests passed. The PeerJS offline browser check, responsive game browser checks, party browser suite, WebGL, PWA and puzzle browser suites passed individually. The browser transport tests use a mock, and a real cross-network player-to-player session remains unverified.
- Party transport tests cover interrupted links, automatic reconnect, manual retry, host exit, and stopping retries after the host closes the room. Seats are assigned by the host and bound to a private resume secret. Duel guests can submit only guest actions, while round/revision/sequence checks reject stale or duplicate moves. Bounded message and game-view validation guard network inputs. Host migration is intentionally not attempted because party game state is held by the host.
- The multiplayer audit reviewed both duel and party startup, room admission, actor/seat assignment, recovery secrets, message validation, state redaction and reconnect behavior. Direct real-world cross-network testing remains open.
- Added Expert-tier legality checks across all turn-based bot games, including UNO, chess and Battleship, plus all difficulty levels for real-time Pong and Snake bot actions.
- The party lobby exposes its saved-friend invitation action and falls back to a private invite link when the friend service is unavailable.
- A browser scenario now runs a six-seat UNO party alongside a separate duel party and confirms that actions and game state remain isolated across both rooms. This verifies application-level isolation under the mocked transport.

## Release blocker update

- Duel startup now times out during signaling and while waiting for the first game state. Timed-out and failed connections release the seat even if the network library emits no close event.
- OAuth returns to the deployment that started sign-in. An isolated staging project and its redirect allowlist are still needed to verify live authentication.
- The database-admin report queue and review controls passed fresh and upgrade PostgreSQL tests, along with the catalog-wide permission and row-level security checks, per-account request budgets, and ranked timeout and duplicate resignation checks. Operator review is available through SQL. Automated sanctions and broader ranking fraud checks remain open.
- Updated the PWA cache and verified that installed clients can apply the update and run the solo bot worker offline. Cross-network play and physical-device testing remain open.

## AI privacy verification

- Reviewed solo and party bot call paths. UNO and Battleship use actor-specific views, drawing guesses use public strokes only, and party bots receive sanitized group views. Existing group-game code already separates private quiz/RPS answers and Memory observations.
- Added a UI regression test that captures the actual solo UNO and Battleship bot inputs and confirms the human hand and fleet are hidden. Multiplayer AI and game rules remain unchanged.

## Friend-list verification

- Friend lists support name filtering, private activity status, report/block/remove actions, and party invitations to friends who allow them.
- Added a browser flow that checks filtering behavior and sends a party invite with the active six-character room code. Verified at desktop width with the mocked account service.

## Phase 13 — Installable application

- [x] Implement PWA support
- [x] Add application icons
- [x] Add installation functionality
- [x] Add offline support for compatible solo games
- [x] Add safe update handling
- [x] Add cache version management
- [ ] Improve iPhone compatibility
- [ ] Improve Android compatibility
- [ ] Improve Windows compatibility
- [ ] Improve macOS compatibility
- [x] Add optional fullscreen gameplay

## Phase 14 — Performance optimization

- [ ] Optimize GPU usage
- [x] Optimize CPU usage
- [ ] Optimize memory usage
- [ ] Optimize asset loading
- [x] Optimize network traffic
- [ ] Implement geometry instancing where beneficial
- [ ] Implement texture compression where appropriate
- [ ] Improve adaptive resolution
- [x] Add automatic graphics quality
- [ ] Improve Low, Medium, High and Ultra presets
- [ ] Prevent memory leaks
- [x] Release unused graphics resources
- [x] Reduce background resource use
- [x] Preserve reduced-motion settings
- [ ] Compare against the original baseline

## Phase 15 — Security

- [x] Audit dependencies
- [x] Fix known vulnerabilities
- [x] Audit database permissions
- [x] Audit row-level security
- [ ] Audit authentication tokens
- [ ] Audit input validation
- [ ] Audit multiplayer message validation
- [ ] Audit account permissions
- [x] Audit shop transactions
- [ ] Audit leaderboard integrity
- [ ] Audit private information exposure
- [x] Add rate limiting where appropriate
- [ ] Verify secrets are absent from commits
- [x] Run security regression tests

## Phase 16 — Complete quality assurance

- [x] Run every unit test
- [x] Run every integration test
- [x] Run every browser test
- [x] Run every WebGL test
- [x] Test every game
- [x] Test every difficulty
- [x] Test multiplayer modes
- [x] Test all graphics presets
- [x] Test all cosmetic categories
- [x] Test database transactions
- [ ] Test account creation and authentication
- [x] Test mobile portrait
- [x] Test mobile landscape
- [x] Test desktop
- [ ] Test keyboard accessibility
- [x] Test reduced motion
- [x] Capture gameplay screenshots
- [ ] Fix regressions
- [x] Repeat testing after fixes

## Phase 17 — Release preparation

- [ ] Review every changed file
- [ ] Remove unused code
- [ ] Remove abandoned prototypes
- [ ] Remove unnecessary dependencies
- [x] Update the README
- [x] Update development documentation
- [x] Update the roadmap
- [x] Create a complete changelog
- [x] Prepare rollback instructions
- [x] Prepare deployment instructions
- [x] Verify GitHub Actions results
- [x] Update draft PR #2
- [x] Confirm production remains unchanged

## Checkpoint for the next development session

- Branch `arcade-3d`. The 3.2 starting commit is `e6e2f8e`. The commit containing this checkpoint and its parent record the 4.0 work so far. Draft PR #2 is the integration target.
- 109 unit tests passed. Coverage passed for all 15 main games, all eight party variants, software WebGL at four viewport sizes, fallback to 2D, and mock account and party flows. Unit coverage includes stale auth results, corrupt pending events, and exhaustive Hard Classic play from either seat.
- Reproduce performance with `npm run benchmark`. On Linux x64 with Node 24.24.0, 31 opening samples put Hard Classic at 117.70 ms median and 153.08 ms p95 before changes, and 6.47 ms and 8.08 ms after. Other measured games were Ultimate, Connect Four, Chess, Checkers, Reversi and Golf. These are CPU timings, not GPU or physical-device measurements.
- Audit observations. Supabase social commands check the actor and expose restricted RPCs. Ranked results are server-validated. Party results are host-authoritative and separate from rankings. Browser account/party tests stub provider/transport. The existing SQL assertions passed again for 4.0 with an isolated PostgreSQL instance and minimal Supabase auth stubs. A full repository read and end-to-end authentication and networking audits remain open.
- Fixed during this audit. A stale startup session lookup could replace a newer sign-in. Corrupt pending data could prevent recording progress. Duplicate pending round events now collapse before upload. Hard Classic now reuses exact board evaluations during the search.
- Visual work so far. The library comes before account summaries. The homepage has a Browse games link, a keyboard skip link, better card text spacing, and motion-aware page fades. The 3D switch announces loading while retaining a playable 2D board. Result cards distinguish victory, defeat and draws. The mobile browser test checks the skip link and instant navigation with reduced motion.
- External blockers. The connected Supabase project is production. Live auth, real cross-network tests, physical-device performance, and platform-specific installation still need genuine staging or devices. Keep the existing mock and isolated SQL checks.
- Next steps. Finish the file inventory and static auth, SQL and transport review. Re-run the SQL cases in isolation and record current-commit results. Finish Phase 2 by extending the 3D loading treatment to all launch paths and improving settings and card layout. Use the baseline and the existing WebGL suite to verify configurable lighting and shadows in Phase 3. Later phases retain their original order and unchecked items.

## Resume checkpoint

- Started from `efb1d91`. Its push and pull request GitHub Actions runs passed. Keep changes on `arcade-3d` in draft PR #2.
- Implemented warm key and violet fill lighting, shadow maps selected by the existing graphics preset, and teardown of shadow maps. Low and Medium omit shadows. High and Ultra use 512 and 1024 maps.
- UNO now animates the visible hand when entering a round and the face-up discard when it changes. Hidden hands and the 2D control path are unchanged. The current WebGL suite exercises entry and legal interaction. Precise animation timing and multi-peer reduction of motion still need dedicated assertions, so the related checklist items remain open.
- 109 unit tests and the four-viewport software WebGL suite passed. The screen capture of Connect Four under Ultra was produced by Chromium. No physical GPU benchmark was run. No database or production setting was changed.
- Exact next task. In `three-browser.cjs`, add a deterministic check that compares the UNO hand and discard animation start/end, including a reduced-motion context and an already-rendered hand refresh. Then finish the Phase 1 file audit and the open Phase 2 loading/settings/card work before continuing with the remaining Phase 3 items. Repeat affected checks before committing and keep the unresolved live account, physical device and cross-network tasks open.

## Latest takeover checkpoint

Boer Arcade 4.0 development checkpoint. 48/236 verified checklist items (20.3%). Previous checkpoint: 15/236 (6.4%). Added 33 verified items, not a percentage of total engineering effort or release readiness.

### Phase progress
1 — Existing system audit: 6/11 (54.5%)
2 — Professional visual overhaul: 10/14 (71.4%)
3 — Advanced 3D graphics: 5/17 (29.4%)
4 — Immersive multiplayer world: 3/16 (18.8%)
5 — Avatar customization: 10/12 (83.3%)
6 — Personalized arcade rooms: 8/12 (66.7%)
7 — Item shop and progression: 0/17 (0.0%)
8 — Social features: 0/11 (0.0%)
9 — Competitive gameplay: 0/12 (0.0%)
10 — Advanced AI opponents: 0/15 (0.0%)
11 — Additional games: 0/12 (0.0%)
12 — Multiplayer reliability: 0/15 (0.0%)
13 — Installable application: 5/11 (45.5%)
14 — Performance optimization: 0/15 (0.0%)
15 — Security: 1/14 (7.1%)
16 — Complete quality assurance: 0/19 (0.0%)
17 — Release preparation: 0/13 (0.0%)

### Changes
- Fixed UNO's first visible hand animation in pass-device play. Added deterministic assertions for deal/discard start and settle, same-hand refresh, and reduced motion.
- Improved library card labels, mode descriptions, chess loading/error state, and accessible home graphics settings. Persist 2D/3D default, quality and table finish locally; WebGL remains lazy-loaded.
- Added original procedural customizable 3D avatars: hair, hats, shirts, trousers, shoes, accessories and shirt colors. Validated options, saved current outfit locally, seat-bound cosmetics and host snapshots. No separate preview editor or multiple saved outfit slots yet.
- Added host-controlled private room styling: wall, flooring, lighting, table finishes and lounge choices (sofa/plants). Saved current configuration locally and synchronized to guests. Guest override attempts are rejected. No free furniture placement, multiple connected rooms, named presets or separate room preview yet.
- Added installable web-app manifest, SVG and 192/512 PNG icons, browser install controls and iOS instructions, public-shell-only service worker, versioned scope-specific caches, offline indicators, optional fullscreen control and guarded updates. Fixed cache canonical-home overwrite from a fragment URL. Offline local/solo tests passed. Native platform installation and fullscreen device behavior remain unverified; online services and external dependencies require connectivity.
- Added isolated PostgreSQL CI service, real database-role permission assertions and rollback-only wallet/shop/friends/ranked regression tests. Reviewed private schema and auth command source; the complete database/auth/network audit and live staging tests remain open. No production credentials or database operations.
- No new games, production database migrations, or paid services. Existing 15 main games and eight party variants retained. No new performance benchmark; prior Hard Classic Linux CPU median 117.70 to 6.47 ms, p95 153.08 to 8.08 ms remains the reference.

### Verification
- 111 unit tests passed, zero failed.
- All 15 main games, eight party variants and software WebGL across four viewport sizes passed; six-tab mock party tests covered appearance/room sync and permission boundaries.
- UNO animation timing, reduced motion, offline local/solo gameplay, public-cache exclusion for private API requests, and multi-tab update protection passed.
- PostgreSQL isolated regression and role-boundary jobs passed.
- Full implementation PR checks passed: https://github.com/Thatboer/Games/actions/runs/48718608496
- Earlier complete combined CI with screenshots: https://github.com/Thatboer/Games/actions/runs/48718274535
- Actual screenshots: https://github.com/Thatboer/Games/actions/runs/48718274535/artifacts/16487999453

### Handoff
- 31 implementation commits plus this documentation commit in this takeover session.
- Latest verified implementation: https://github.com/Thatboer/Games/commit/5790eb4c8a18f84034872b6eb8581ab067849acc
- Branch: https://github.com/Thatboer/Games/tree/arcade-3d
- Draft PR: https://github.com/Thatboer/Games/pull/2
- Checklist: https://github.com/Thatboer/Games/blob/arcade-3d/ROADMAP.md
- Production: nothing merged to main or deployed; production Supabase unchanged.
- External blockers: staging Supabase unavailable; physical iOS/Android/desktop installation and GPU benchmarks, real cross-network multiplayer and live sign-in remain unverified.

### Exact next steps
Finish static repository, account/auth and transport audits; review remaining loading paths and homepage. Complete graphics effects and board animations. Then implement connected lobby rooms, collision and navigation, wardrobe slots and dedicated previews, and room presets/furniture placement. Continue unchecked roadmap items, testing each batch. Keep final release QA open until the implementation is complete. Do not deploy or modify production.


## Checkpoint: connected world, customization and puzzle expansion

Boer Arcade 4.0 development checkpoint. 77/236 verified checklist items (32.6%), up from 48/236 (20.3%). 29 additional verified items. Checklist share is not a measure of total engineering effort or release readiness.

### Phase progress
1 — Existing system audit: 6/11 (54.5%)
2 — Professional visual overhaul: 10/14 (71.4%)
3 — Advanced 3D graphics: 9/17 (52.9%)
4 — Immersive multiplayer world: 11/16 (68.8%)
5 — Avatar customization: 12/12 (100.0%)
6 — Personalized arcade rooms: 12/12 (100.0%)
7 — Item shop and progression: 4/17 (23.5%)
8 — Social features: 1/11 (9.1%)
9 — Competitive gameplay: 1/12 (8.3%)
10 — Advanced AI opponents: 0/15 (0.0%)
11 — Additional games: 3/12 (25.0%)
12 — Multiplayer reliability: 2/15 (13.3%)
13 — Installable application: 5/11 (45.5%)
14 — Performance optimization: 0/15 (0.0%)
15 — Security: 1/14 (7.1%)
16 — Complete quality assurance: 0/19 (0.0%)
17 — Release preparation: 0/13 (0.0%)

### Changes
- Connected arcade and lounge with walkable doorway, four additional cabinets, host-validated movement, wall/furniture/avatar collision and bounded camera. Fixed dropped door requests by separating movement and doorway rate limits. Guest movement is authoritative rather than predictive.
- Added wardrobe previews (accessible vector rendering), three local outfit slots, three room slots, named presets, three fixed furniture positions and decorative panels/neon. Old saves are normalized. No unrestricted furniture placement.
- Added board-piece slides and placement effects, camera interpolation, avatar walking/sitting motion, press-and-hold movement and optional victory particles; reduced-motion behavior retained. Physical touch hardware is not yet tested.
- Added three original 2D solo puzzles: 2048, uniquely solvable Sudoku (three difficulties), and five-letter Word Guess, with keyboard/touch controls and offline public-shell caching. The existing 15 main games and eight party variants remain. No new puzzle multiplayer or ranked integration.
- Added 12 solo achievements, level progress, inventory ownership filters, theme previews, profile improvements, friends filtering and match-history final-board view. Existing XP/currency rules unchanged; final boards are not full replays.
- Added legacy main-page duel sequencing, bounded messages and snapshot validation. Actor/round validation and duplicate rejection tested. Full transport and identity/reconnection audit remains open.
- Added cancellable background worker for medium/hard public-board solo AI (eight games) with main-thread fallback and stale-result rejection, plus public-ball Pong impact prediction. Chess, party and hidden-information bots were not moved. Unit and database steps passed; browser/worker verification is pending. The AI checklist item remains open.

### Verification
- Full prior implementation: 121 unit tests, zero failures, 15 main games, eight mock party variants, six-tab multiplayer, WebGL/2D fallback, account mock UI, offline PWA and all three puzzles at four viewport sizes; isolated PostgreSQL and real role-boundary assertions passed.
- Push: https://github.com/Thatboer/Games/actions/runs/48724705465
- PR: https://github.com/Thatboer/Games/actions/runs/48724711238
- Actual browser screenshot artifact: https://github.com/Thatboer/Games/actions/runs/48724705465/artifacts/16491717642
- Worker update: https://github.com/Thatboer/Games/actions/runs/48725255446 (browser checks not yet confirmed).
- No new device GPU benchmarks; no real cross-network multiplayer, live auth or production database tests. Earlier doorway-race and title-assertion failures were corrected and the subsequent full suite passed.

### Handoff and next steps
- Ten implementation/fix commits in this continuation, plus this checkpoint.
- Latest full verified implementation before AI update: https://github.com/Thatboer/Games/commit/7983aff5f24b8e47dd470dfa4f4cfff77b722066
- AI implementation: https://github.com/Thatboer/Games/commit/9e27cdc9055d287f9c0ea7f6c10e1c386542c499
- Branch: https://github.com/Thatboer/Games/tree/arcade-3d
- Draft PR: https://github.com/Thatboer/Games/pull/2
- Production untouched: no merge, deployment or production Supabase changes.
- Next: confirm worker browser checks if pending and repair any regressions; then complete cabinet-to-match transitions/spectators, improve the remaining game models and audio, expand AI and competitive/social features, and continue the additional-game list. Complete staging auth, transport, physical-device tests and final security/release checks before deployment.


## AI verification and autonomous continuation checkpoint

- Verified GitHub Actions run #203 (48725255446) passed: 122 unit tests, zero failures, full browser suite, software WebGL at four viewports, six-tab mock multiplayer, offline shell, all three solo puzzles, AI worker and cancellation, and isolated PostgreSQL permission tests.
- AI worker checklist item is now verified: 78/236 (33.1%). Worker scope is medium/hard public-board solo AI; other modes remain subject to the open AI checklist.
- Verified run: https://github.com/Thatboer/Games/actions/runs/48725255446
- Next batch: additional games (Dominoes, Mahjong Solitaire, Ludo, Backgammon and the remaining sports/table games), then remaining graphics, social, competitive, security and QA items. Run tests and mark only verified work complete. Continue independent items when external verification is blocked. Never modify production or merge main.
