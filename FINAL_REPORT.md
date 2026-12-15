# Boer Arcade 4.0 rebuild checkpoint

## Current implementation status

The dedicated claude-arcade-rebuild branch started from the prior rebuild setup at 254de61. This checkpoint implements the typed Connect Four, Classic Tic-Tac-Toe, Gomoku, Reversi and Ultimate Tic-Tac-Toe migrations using a shared deterministic game contract. It does not represent a full product rebuild or release candidate.

The core arcade has 15 main games, eight party variants and 12 additional local games. The existing static app, profile/account flows, party transport, PWA and optional 3D worlds remain in place. All five migrated modules conform to the shared contract and route through existing adapters while preserving serialized game-state formats.

## Current verification

- Strict TypeScript typecheck passed.
- npm test passed 183 tests with no failures, including focused Connect Four, Classic Tic-Tac-Toe, Gomoku, Reversi and Ultimate Tic-Tac-Toe tests and 100 randomized game simulations.
- npm run test:browser passed all browser scripts, including 15 main-game launches, six-tab mocked party transport, software WebGL at 1440×900, 390×844, 320×740 and 844×390, PWA/offline coverage and 12 solo games.
- npm audit --audit-level=low found zero vulnerabilities in the locked npm dependency graph. Browser evidence screenshots are in rebuild-evidence/.
- npm run benchmark passed on Node 24.24.0, Linux x64. Values and limits are documented in PERFORMANCE_REPORT.md.
- Live auth, live database, real cross-network transport, physical-device behavior and hardware GPU performance remain unverified.

The dedicated branch is published at https://github.com/Thatboer/Games/tree/claude-arcade-rebuild and is under draft PR #4 at https://github.com/Thatboer/Games/pull/4. It has not been merged or deployed. No production Supabase data or settings were changed. GitHub Actions has not started a run for PR #4 yet, so the test results listed above are from this workspace.

---

# Earlier arcade-3d checkpoint reference

**172/237 verified (72.6%).** Progress moved from 98/237 (41.4%) to 172/237. 74 more items are verified, and 65 are open. Changes are on `arcade-3d` in [draft PR #2](https://github.com/Thatboer/Games/pull/2).

## Verified phase totals

| Phase | Verified | Completion |
| --- | ---: | ---: |
| 1 — Existing system audit | 6/11 | 54.5% |
| 2 — Professional visual overhaul | 11/14 | 78.6% |
| 3 — Advanced 3D graphics | 17/18 | 94.4% |
| 4 — Immersive multiplayer world | 15/16 | 93.8% |
| 5 — Avatar customization | 12/12 | 100.0% |
| 6 — Personalized arcade rooms | 12/12 | 100.0% |
| 7 — Item shop and progression | 16/17 | 94.1% |
| 8 — Social features | 8/11 | 72.7% |
| 9 — Competitive gameplay | 8/12 | 66.7% |
| 10 — Advanced AI opponents | 11/15 | 73.3% |
| 11 — Additional games | 12/12 | 100.0% |
| 12 — Multiplayer reliability | 6/15 | 40.0% |
| 13 — Installable application | 7/11 | 63.6% |
| 14 — Performance optimization | 6/15 | 40.0% |
| 15 — Security | 1/14 | 7.1% |
| 16 — Complete quality assurance | 15/19 | 78.9% |
| 17 — Release preparation | 9/13 | 69.2% |

## Implemented and verified

- Fixed the invalid PostgreSQL test block and profile progression assertions. Clean and previous-schema PostgreSQL jobs passed. Two concurrent authenticated requests claimed one daily reward and bought one cosmetic for the correct server price. The final wallet retained 50 coins and one unlock.
- Verified eight equipment categories in isolated PostgreSQL and Chromium. The wallet rejects unpaid equipment and duplicate charges. Added level tiers and progression assertions.
- Verified one-use friend invitations, opt-in recent activity with expiration, private party invitations, blocking, private reports, casual and ranked isolation, widening skill bands, opt-in leaderboards, repeat-match rating limits, consent rematches and move-by-move replay.
- Fixed matchmaking cancellation while a queue write was in flight. Scoped social responses to the active view and corrected a stale privacy confirmation after changing tabs.
- Added live, read-only party spectator boards for Classic and Connect Four and public round status for other games. Hidden cards, fleets and secret choices stay out of spectator data. Skipped identical spectator packets, with a browser assertion covering 20 repeated snapshots.
- Added reduced-motion-aware party transitions, faster touch controls, better camera collision, audio lifecycle cleanup, native fullscreen on supported browsers, hidden-tab render suspension, and game ticks that stop when no match is playable.
- Reused rendered card textures across equivalent 3D UNO frames and bounded the cache. Released old instance buffers and verified real 3D UNO refresh avoids rerasterizing unchanged card faces.
- Verified upgraded Expert and Hard strategy decisions. Reduced Snake opponent CPU work while preserving 72 seeded decisions across Easy, Medium and Hard. The bounded Mahjong test verified eight solvable boards without a long search.

## Test and screenshot evidence

- [Latest fully verified implementation](https://github.com/Thatboer/Games/actions/runs/49045606736) at [a0c3123](https://github.com/Thatboer/Games/commit/a0c31233c81899d82d9f88fe13e39248e01ae293) passed **156 unit tests**, the full browser and WebGL suites, 15 main games, eight party variants, 12 offline games, six mock network clients, both isolated database jobs and the locked npm package audit. The locked audit reported zero vulnerabilities.
- [Current verified screenshots](https://github.com/Thatboer/Games/actions/runs/49045606736/artifacts/16647540448) include 3D games, mobile and desktop, the party spectator board, and the connected lounge. Browsers ran at 1440×900, 390×844, 320×740 and 844×390 for 3D.
- Windows / Node 26.14.0 locally passed **63 ordinary regression tests**, plus three targeted UI and three targeted bot tests that do not use the Chess dependency. Playwright and PostgreSQL verification used CI because the Windows environment lacked those dependencies and could not resolve the registry.
- [d0b2026](https://github.com/Thatboer/Games/commit/d0b20266fa7a9989d798de05aae75b1b8dc9a7e0) adds immediate manual reconnect, additional 3D board themes, and an audit of npm-resolved browser CDN dependencies. Those follow-up browser tests and runtime audit are pending on the implementation commit.

## CPU benchmarks

Windows x64, Node 26.14.0. The Hard opening benchmark used 31 samples after five warmups. Moves had to be accepted by the engine. Chess was excluded from Windows measurements because the package registry was inaccessible.

| Game | Median | p95 |
| --- | ---: | ---: |
| Classic | 5.76 ms | 7.18 ms |
| Ultimate | 15.44 ms | 19.28 ms |
| Connect Four | 6.40 ms | 9.14 ms |
| Checkers | 3.23 ms | 5.03 ms |
| Reversi | 0.33 ms | 0.52 ms |
| Golf | 0.20 ms | 0.96 ms |

| Local regression benchmark | Before | After |
| --- | ---: | ---: |
| Snake move median | 0.2608 ms | 0.0156 ms |
| Snake move p95 | 0.2774 ms | 0.0174 ms |
| Eight seeded Mahjong boards | Stopped after several minutes | ~41 ms |

Snake measurements averaged 120 decisions per sample across 31 batches. Software WebGL validates rendering, while physical GPU, mobile installation, battery and network benchmarks remain open.

## Implementation commits

- [fdaa341](https://github.com/Thatboer/Games/commit/fdaa341ba8e0048cd460dbcb9939e89ba6dead7e) repaired SQL and profile tests.
- [870d3f4](https://github.com/Thatboer/Games/commit/870d3f4205582f1afb19568767e8379696f0fe29) fixed queue cancellation, 3D teardown, fullscreen and audio.
- [9c76410](https://github.com/Thatboer/Games/commit/9c764105e3405d6e2b691af7a2f97cca1038a97a) improved lobby touch input and repaired the event harness.
- [0285b54](https://github.com/Thatboer/Games/commit/0285b54784f62c4d3f7c41189114ec4bbb29465c) added live spectator boards.
- [b55bdb4](https://github.com/Thatboer/Games/commit/b55bdb4f3ca953bc67a38f73a105e14925184854) tested ranked widening, repeat pairing and leaderboard privacy.
- [394a9ea](https://github.com/Thatboer/Games/commit/394a9ea913ed2cba74881e8c93a3fc12a30d4ba1) deduplicated spectator traffic and expanded browser coverage for eight equipment categories and actual Web Audio.
- [31e1a8b](https://github.com/Thatboer/Games/commit/31e1a8b418bc4671171a623311da67fe185e19d4) added match transitions, concurrent wallet verification and release documentation.
- [497d1a0](https://github.com/Thatboer/Games/commit/497d1a00f130eaea3aa6945d04244c5eb828dbe2) stopped idle match timers.
- [93a1ea5](https://github.com/Thatboer/Games/commit/93a1ea5402f88bd37beb0e8e28d71de12bcffba0) added presence and invite regression coverage and scoped social callbacks.
- [e47cb2d](https://github.com/Thatboer/Games/commit/e47cb2d2f157f2800f823b701b853c42c83f2b38) fixed the stale toast, reused 3D UNO textures and improved camera collision.
- [a0c3123](https://github.com/Thatboer/Games/commit/a0c31233c81899d82d9f88fe13e39248e01ae293) optimized Snake AI and added the lockfile audit.
- [d0b2026](https://github.com/Thatboer/Games/commit/d0b20266fa7a9989d798de05aae75b1b8dc9a7e0) added manual reconnect, more 3D board styles and a browser dependency audit.

## Open work

Real cross-network multiplayer, live staging auth, physical platform testing, moderation operations, tournaments, full security review, and final release verification remain open. Production Pages, main, Windows settings and production Supabase received no changes.

### 1 — Existing system audit

- Read the entire repository
- Audit database architecture
- Audit authentication
- Audit multiplayer networking
- Fix existing bugs

### 2 — Professional visual overhaul

- Redesign the homepage
- Create consistent loading screens
- Remove inconsistent or unfinished visual elements

### 3 — Advanced 3D graphics

- Improve all 23 existing game experiences

### 4 — Immersive multiplayer world

- Add game invitations inside the lobby

### 7 — Item shop and progression

- Improve XP balancing

### 8 — Social features

- Improve friend lists
- Add moderation controls
- Protect personal information

### 9 — Competitive gameplay

- Add private tournaments
- Add tournament brackets
- Prevent fraudulent match results
- Prevent ranking manipulation

### 10 — Advanced AI opponents

- Audit AI across all games
- Improve Easy
- Improve Medium
- Keep hidden player information out of bots

### 12 — Multiplayer reliability

- Audit connection handling
- Handle host disconnections
- Evaluate safe host migration
- Improve latency handling
- Prevent player impersonation
- Prevent unauthorized room access
- Validate all multiplayer messages
- Test simultaneous matches
- Test unstable connections

### 13 — Installable application

- Improve iPhone compatibility
- Improve Android compatibility
- Improve Windows compatibility
- Improve macOS compatibility

### 14 — Performance optimization

- Optimize GPU usage
- Optimize memory usage
- Optimize asset loading
- Implement geometry instancing where beneficial
- Implement texture compression where appropriate
- Improve adaptive resolution
- Improve Low, Medium, High and Ultra presets
- Prevent memory leaks
- Compare against the original baseline

### 15 — Security

- Audit dependencies
- Fix known vulnerabilities
- Audit database permissions
- Audit row-level security
- Audit authentication tokens
- Audit input validation
- Audit multiplayer message validation
- Audit account permissions
- Audit shop transactions
- Audit leaderboard integrity
- Audit private information exposure
- Add rate limiting where appropriate
- Verify secrets are absent from commits

### 16 — Complete quality assurance

- Test every difficulty
- Test account creation and authentication
- Test keyboard accessibility
- Fix regressions

### 17 — Release preparation

- Review every changed file
- Remove unused code
- Remove abandoned prototypes
- Remove unnecessary dependencies

## Previous checkpoint

## Current checkpoint

**111 of 237 items verified (46.8%).** Thirteen additional items verified against isolated PostgreSQL and the mock social controller. Draft PR #2 remains the integration branch.

| Phase | Verified | Completion |
| --- | ---: | ---: |
| 1 — Existing system audit | 6/11 | 54.5% |
| 2 — Professional visual overhaul | 10/14 | 71.4% |
| 3 — Advanced 3D graphics | 15/18 | 83.3% |
| 4 — Immersive multiplayer world | 11/16 | 68.8% |
| 5 — Avatar customization | 12/12 | 100.0% |
| 6 — Personalized arcade rooms | 12/12 | 100.0% |
| 7 — Item shop and progression | 6/17 | 35.3% |
| 8 — Social features | 6/11 | 54.5% |
| 9 — Competitive gameplay | 6/12 | 50.0% |
| 10 — Advanced AI opponents | 3/15 | 20.0% |
| 11 — Additional games | 12/12 | 100.0% |
| 12 — Multiplayer reliability | 3/15 | 20.0% |
| 13 — Installable application | 6/11 | 54.5% |
| 14 — Performance optimization | 1/15 | 6.7% |
| 15 — Security | 1/14 | 7.1% |
| 16 — Complete quality assurance | 1/19 | 5.3% |
| 17 — Release preparation | 0/13 | 0.0% |

### Verified in this checkpoint

- Add optional daily free rewards without missed-day penalties
- Prevent unauthorized purchases
- Add private party invitations
- Add privacy settings
- Add blocking functionality
- Add reporting functionality
- Keep social interactions private by default
- Add casual matchmaking
- Add skill-based ratings
- Add game replay where practical
- Add rematch options
- Validate competitive results server-side
- Test database transactions

### Implementation and regression results

- [fdaa341](https://github.com/Thatboer/Games/commit/fdaa341ba8e0048cd460dbcb9939e89ba6dead7e) repairs the profile XP/tier assertions and PostgreSQL procedural syntax. The SQL suite checks ownership, exact server prices, repeated buys, reset items and account isolation across every paid category. Both the clean schema and legacy upgrade passed in isolated PostgreSQL on [run 49042939641](https://github.com/Thatboer/Games/actions/runs/49042939641). The database job also passed [run 49043473930](https://github.com/Thatboer/Games/actions/runs/49043473930).
- [870d3f4](https://github.com/Thatboer/Games/commit/870d3f4205582f1afb19568767e8379696f0fe29) serializes matchmaking queue/cancel operations, releases 3D instance buffers, skips hidden-tab rendering, fixes lobby walking animation, gates ambient playback behind a gesture, and shares fullscreen state between main games and puzzles. A Windows controller test covered 32 mock social RPC interactions. The Playwright tests include a delayed queue/cancel regression and a real fullscreen round trip.
- The follow-up improves touch movement with immediate presses, hold-to-repeat, cancel on focus loss and larger portrait touch targets. It updates the simulated DOM event API for media initialization. The full test job at 870d3f4 reported 4 harness failures from the missing event method. Rerun the full browser and unit suite on the follow-up commit.
- Local Windows / Node 26.14.0: **60 tests passed, 0 failed**, spanning profile/auth, media/rendering/movement, eight party variants, 12 additional games, UNO and legacy rules. The old Mahjong solution search ran for minutes in this environment. The bounded top-down search verified eight seeded boards in roughly 41 ms locally. Suite time was about 405 ms. These are test CPU timings.
- Screenshots from a prior full browser run remain available in the [GitHub workflow artifact](https://github.com/Thatboer/Games/actions/runs/48724705465/artifacts/16491717642). Capture fresh screenshots from the updated commit when browser CI passes. No physical GPU, network or battery benchmark was run here.

### Remaining verification

The categories below contain all currently open checklist items. Browser and physical-device acceptance, real cross-network party transport and live staging auth remain open. Local npm and GitHub hostnames failed to resolve, and the available local runtime did not have PostgreSQL or Playwright. Use isolated GitHub CI for full integration evidence. Production database, Windows settings, main and deployment were left untouched.

#### 1 — Existing system audit

- Read the entire repository
- Audit database architecture
- Audit authentication
- Audit multiplayer networking
- Fix existing bugs

#### 2 — Professional visual overhaul

- Redesign the homepage
- Create consistent loading screens
- Remove inconsistent or unfinished visual elements
- Avoid emojis in the interface

#### 3 — Advanced 3D graphics

- Improve all 23 existing game experiences
- Add improved sound effects
- Add optional ambient music

#### 4 — Immersive multiplayer world

- Improve camera collision
- Improve mobile movement controls
- Add game invitations inside the lobby
- Add smooth transitions into matches
- Improve spectator experiences

#### 7 — Item shop and progression

- Add avatar clothing
- Add table finishes
- Add board themes
- Add card themes
- Add room decorations
- Add profile backgrounds
- Add player titles
- Add victory animations
- Expand player levels
- Improve XP balancing
- Prevent currency duplication

#### 8 — Social features

- Improve friend lists
- Add private friend invitations
- Add online presence controls
- Add moderation controls
- Protect personal information

#### 9 — Competitive gameplay

- Improve ranked matchmaking
- Add private tournaments
- Add tournament brackets
- Add optional leaderboards
- Prevent fraudulent match results
- Prevent ranking manipulation

#### 10 — Advanced AI opponents

- Audit AI across all games
- Improve Easy
- Improve Medium
- Improve Hard
- Add Expert where appropriate
- Improve chess AI
- Improve checkers AI
- Improve Ultimate Tic-Tac-Toe AI
- Improve Battleship AI
- Improve Connect Four AI
- Keep hidden player information out of bots
- Benchmark AI response times

#### 12 — Multiplayer reliability

- Audit connection handling
- Handle host disconnections
- Evaluate safe host migration
- Improve latency handling
- Prevent player impersonation
- Prevent unauthorized room access
- Validate all multiplayer messages
- Test two through six players
- Test simultaneous matches
- Test spectators
- Test unstable connections
- Test private game-state isolation

#### 13 — Installable application

- Improve iPhone compatibility
- Improve Android compatibility
- Improve Windows compatibility
- Improve macOS compatibility
- Add optional fullscreen gameplay

#### 14 — Performance optimization

- Optimize GPU usage
- Optimize CPU usage
- Optimize memory usage
- Optimize asset loading
- Optimize network traffic
- Implement geometry instancing where beneficial
- Implement texture compression where appropriate
- Improve adaptive resolution
- Improve Low, Medium, High and Ultra presets
- Prevent memory leaks
- Release unused graphics resources
- Reduce background resource use
- Preserve reduced-motion settings
- Compare against the original baseline

#### 15 — Security

- Audit dependencies
- Fix known vulnerabilities
- Audit database permissions
- Audit row-level security
- Audit authentication tokens
- Audit input validation
- Audit multiplayer message validation
- Audit account permissions
- Audit shop transactions
- Audit leaderboard integrity
- Audit private information exposure
- Add rate limiting where appropriate
- Verify secrets are absent from commits

#### 16 — Complete quality assurance

- Run every unit test
- Run every integration test
- Run every browser test
- Run every WebGL test
- Test every game
- Test every difficulty
- Test multiplayer modes
- Test all graphics presets
- Test all cosmetic categories
- Test account creation and authentication
- Test mobile portrait
- Test mobile landscape
- Test desktop
- Test keyboard accessibility
- Test reduced motion
- Capture gameplay screenshots
- Fix regressions
- Repeat testing after fixes

#### 17 — Release preparation

- Review every changed file
- Remove unused code
- Remove abandoned prototypes
- Remove unnecessary dependencies
- Update the README
- Update development documentation
- Update the roadmap
- Create a complete changelog
- Prepare rollback instructions
- Prepare deployment instructions
- Verify GitHub Actions results
- Update draft PR #2
- Confirm production remains unchanged

## Earlier checkpoints

Boer Arcade 4.0 development checkpoint. 78/236 verified checklist items (33.1%), up from 48/236 (20.3%). 29 additional verified items. Checklist share is not a measure of total engineering effort or release readiness.

## Phase progress
1 — Existing system audit: 6/11 (54.5%)
2 — Professional visual overhaul: 10/14 (71.4%)
3 — Advanced 3D graphics: 9/17 (52.9%)
4 — Immersive multiplayer world: 11/16 (68.8%)
5 — Avatar customization: 12/12 (100.0%)
6 — Personalized arcade rooms: 12/12 (100.0%)
7 — Item shop and progression: 4/17 (23.5%)
8 — Social features: 1/11 (9.1%)
9 — Competitive gameplay: 1/12 (8.3%)
10 — Advanced AI opponents: 1/15 (6.7%)
11 — Additional games: 3/12 (25.0%)
12 — Multiplayer reliability: 2/15 (13.3%)
13 — Installable application: 5/11 (45.5%)
14 — Performance optimization: 0/15 (0.0%)
15 — Security: 1/14 (7.1%)
16 — Complete quality assurance: 0/19 (0.0%)
17 — Release preparation: 0/13 (0.0%)

## Changes
- Connected arcade and lounge with walkable doorway, four additional cabinets, host-validated movement, wall/furniture/avatar collision and bounded camera. Fixed dropped door requests by separating movement and doorway rate limits. Guest movement is authoritative rather than predictive.
- Added wardrobe previews (accessible vector rendering), three local outfit slots, three room slots, named presets, three fixed furniture positions and decorative panels/neon. Old saves are normalized. No unrestricted furniture placement.
- Added board-piece slides and placement effects, camera interpolation, avatar walking/sitting motion, press-and-hold movement and optional victory particles; reduced-motion behavior retained. Physical touch hardware is not yet tested.
- Added three original 2D solo puzzles: 2048, uniquely solvable Sudoku (three difficulties), and five-letter Word Guess, with keyboard/touch controls and offline public-shell caching. The existing 15 main games and eight party variants remain. No new puzzle multiplayer or ranked integration.
- Added 12 solo achievements, level progress, inventory ownership filters, theme previews, profile improvements, friends filtering and match-history final-board view. Existing XP/currency rules unchanged; final boards are not full replays.
- Added legacy main-page duel sequencing, bounded messages and snapshot validation. Actor/round validation and duplicate rejection tested. Full transport and identity/reconnection audit remains open.
- Added cancellable background worker for medium/hard public-board solo AI (eight games) with main-thread fallback and stale-result rejection, plus public-ball Pong impact prediction. Chess, party and hidden-information bots were not moved. Full CI passed, including the worker and cancellation tests.

## Verification
- Full prior implementation: 122 unit tests, zero failures, 15 main games, eight mock party variants, six-tab multiplayer, WebGL/2D fallback, account mock UI, offline PWA and all three puzzles at four viewport sizes; isolated PostgreSQL and real role-boundary assertions passed.
- Push: https://github.com/Thatboer/Games/actions/runs/48724705465
- PR: https://github.com/Thatboer/Games/actions/runs/48724711238
- Actual browser screenshot artifact: https://github.com/Thatboer/Games/actions/runs/48724705465/artifacts/16491717642
- Worker update: https://github.com/Thatboer/Games/actions/runs/48725255446 (passed).
- No new device GPU benchmarks; no real cross-network multiplayer, live auth or production database tests. Earlier doorway-race and title-assertion failures were corrected and the subsequent full suite passed.

## Handoff and next steps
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

## Pending implementation batch
- Added layered Mahjong Solitaire and draw dominoes against a computer, with offline integration and rule/browser tests. These two checklist items remain open until full CI passes.

## Isolated expanded-viewport batch
- Larger desktop 3D board using a compact side control rail, viewport-wide stage, compact mobile controls, expanded lobby and tighter camera framing. Added browser measurements and 3D party viewport checks. Pending CI and integration into arcade-3d; do not mark the roadmap item complete yet.

## Integrated verified features
81/237 (34.2%). Integrated larger 3D viewport, verified by CI 48933972500; Mahjong and Dominoes verified by CI 48832063683. Party recovery and RPS network round fix now ported to 4.0, pending regression checks. No production changes.

## Additional games and application batch (pending CI)
Added two-seat Ludo versus a computer, standard single-game Backgammon versus a computer without wagers, and ten-pin Bowling with deterministic aim/power, scoring and tenth-frame rules. All three are local/offline 2D games; bowling uses simplified deterministic pin collision, not a physics simulation. Added engine/browser tests, iOS installation guidance and install prompt coverage. Physical-device testing remains open. No new checklist items checked before CI.

## Party validation and AI batch (pending CI)
Added lobby and eight group-game snapshot validation, active-seat and hidden-state checks, strict reconnect tokens, trivia difficulty using public questions, public-stroke drawing recognition, stronger UNO hard heuristics, and redacted Battleship solo bot inputs. Added unit tests for malformed snapshots, hidden data, templates and legal shots. No broad security or AI checklist completion claimed until verification. Production unchanged.

## Graphics, materials and audio batch (pending CI)
Added an optional automatic quality mode using conservative render-submission timing (not a measured GPU benchmark), improved original chess and fleet meshes, original card-face gradient and geometric details, expanded synthesized effects and opt-in original ambient chords paused in background tabs. Added automatic-quality browser assertion. Audio requires explicit user choice and browser support. No release/production changes.

## Verified December 12 checkpoint
- 94/237 (39.7%) after checking 13 additional items. Latest code a52b811 passed all 134 unit tests, zero failures, full browser/WebGL suite at four sizes, eight solo games, six-tab mock party transport, PWA tests and isolated database CI. All four recent CI runs passed: 49021959428, 49022245581, 49022471645, 49022747199.
- Newly checked: Improve material quality; Add original textures; Improve 3D chess models; Improve Battleship game models; Improve UNO card designs; Improve UNO AI; Improve party game AI; Evaluate and implement Bowling; Evaluate and implement Backgammon; Evaluate and implement Ludo; Improve reconnection; Add installation functionality; Add automatic graphics quality.
- Installation verified via simulated browser prompt, not physical installation. Reconnection verified with mock transport, not real cross-network peers. Original card textures and mesh changes passed browser rendering; automatic quality uses CPU-side timing rather than a GPU benchmark. Audio changes lack dedicated playback verification and remain unchecked. Broad AI privacy, security and final release checks remain open. No production edits in this checkpoint.

## Table sports batch (pending CI)
Added four local 2D table sports: fifteen-ball pool practice with cue/ball collision, pockets and scratches; air hockey against computer; top-down table tennis with serve, bounce and net rules; foosball with six rods and kick controls. Fixed-step simulation, pointer/touch/keyboard controls, responsive canvas, offline integration and tests. These are arcade variants, not full competitive simulators; no checklist credit until CI. Production unchanged.

## Strategy AI and Expert batch (pending CI)
Added bounded iterative Connect Four search with tactical wins/blocks, bounded Checkers and Ultimate search, ordered chess search with mate detection and Expert mode, stronger Battleship heat-map weighting, Expert settings persistence and worker support. Party and real-time non-strategy modes map Expert to their hard behavior. Added legal-action, mate, blocking and CPU response-time tests. Corrected table tennis first-serve bounce and added legal-serve regression. No completion credit until tests pass.

## Private social and competitive systems batch (pending CI)
Added opt-in friend activity and friend-only party invitations with private inbox/expiry/accept/decline, owner-scoped block list/unblock, limited structured reports in non-exposed schema, separate casual queue and widening ranked skill band, consent-based unrated rematches, server move logs and finished-match replay controls. Added disposable PostgreSQL tests and mock-browser controls. New upgrade SQL is for staging review only; no production database access or changes. No completion credit until CI and relevant verification. Moderator review remains an operational requirement; no claim that reports are monitored.

## Cosmetics and progression batch (pending CI)
Added eight server-owned cosmetic categories with free reset items, earned-coin unlock/equip and validated account scope: avatar bomber/varsity, table finishes, board/card themes, room wall decor, profile backgrounds, private titles and victory effects. 2D and applicable 3D effects and shop previews implemented, existing free customization preserved. Updated casual XP weights without reducing existing earned XP, five progression tiers; added wallet/category isolation tests and browser equip check. Added cancelable rematch requests and cleared stale party invite state. All SQL remains development/staging-only. No completion credit pending CI.

## SQL integrity repair (pending CI)
The social/cosmetic draft failed SQL parsing because regex end anchors were expanded by a JavaScript string replacement. Rebuilt schema and upgrade from clean baseline with literal replacements; checked unique dispatcher and balanced dollar delimiters. Added a separate isolated database upgrade test from the actual prior schema. No production access. Prior failed SQL run is retained as evidence.

## Verified table-sports checkpoint
- Run 49037955253 passed both jobs. Four remaining local sports tested and verified; Phase 11 is now 12/12. Roadmap 98/237 (41.4%). Table tennis and pool are documented local arcade adaptations, not competitive or 3D modes. Later AI/social/cosmetic batches await their own regressions.
- Corrected disposable fixture database allowlist for the separate legacy-upgrade test, retaining strict test-only user/database guards.

## Takeover: transport privacy and admission (pending CI)
Baseline 172/237, run 49046100529 passed 156 unit tests, browser, isolated fresh/upgrade database and dependencies jobs. Added actor-specific private-view validation for duels and parties, mandatory monotonic move sequences and bounded revisions, pending connection cap, host-only lobby admission lock (existing seats may reconnect), explicit host-close notification and browser/unit regression coverage. Graceful close notifications are best effort; unexpected host loss still uses bounded retry. No automatic migration of private hands, decks or fleets: a peer-only authority transfer could disclose game secrets or let a different host forge state. Safe continuation would need a trusted server or a fresh consensual match, not replication of private authoritative state. Six-character invite codes are bearer access, not verified account identity. Real cross-network tests and broad security checklist remain open. Production unchanged.

## Account security batch (pending CI)
Baseline dependency audit 49046100529 found 0 development vulnerabilities and 2 low-severity entries for GHSA-8r88-6cj9-9fh5 / transitive Auth JS. Recorded dependency audit as complete (173/237) but kept vulnerability fixes unchecked pending verification. Pinned browser SDK to released Supabase JS 2.120.0 per audit recommendation and upstream release, updated mock routing, raised audit threshold to fail on any known low-or-higher advisory. Added actor-scoped request budgets, strict operation allowlist and integral ranked revision check, rejected anonymous SDK sessions in UI. Added catalog-wide RLS/grant checks, anonymous role checks, separate account budget and reset tests for fresh and upgrade databases. Transactional budgets do not count rejected transactions; ingress abuse controls still need staging verification. No production configuration changes. Live account/token/upgrade compatibility remains unverified. Advisory: https://github.com/advisories/GHSA-8r88-6cj9-9fh5; release: https://github.com/supabase/supabase-js/releases/tag/v2.120.0.

## Verified takeover checkpoint
177/237 (74.7%). Prior full transport run 49048705362 passed 158 unit tests, all browser tests and database jobs. Security run 49048958199 passed dependency audits (zero known npm advisories in checked dependency sets), fresh and upgrade database suites, including catalog grants/RLS, role boundaries, per-account command budgets and concurrent wallet transactions. Unit step passed; browser still running at checkpoint. Verified checklist items: Fix known vulnerabilities; Evaluate safe host migration; Audit shop transactions; Improve XP balancing. Dependency audit recorded in prior commit. Added further explicit quiz/RPS selection redaction checks, pending-connection cleanup, deliberate host-close browser regression and corrected XP documentation; these additional changes await CI. Do not interpret the isolated schema audit as a verified production or cloud-event-table audit. Real device, identity, ingress abuse and cross-network checks still open. No production deployment or database changes.
