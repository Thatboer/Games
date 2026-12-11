# Boer Arcade 4.0 roadmap

Baseline: `e6e2f8e` on `arcade-3d`. Review through draft PR #2. Use free components and earned cosmetic currency. Test each change before checking it off. Keep credentials, production data, and deployment outside development.

## Phase 1 — Existing system audit

- [ ] Read the entire repository
- [x] Review previous development history
- [x] Verify all 15 main games
- [x] Verify all eight party variants
- [x] Verify existing 3D functionality
- [ ] Audit database architecture
- [ ] Audit authentication
- [ ] Audit multiplayer networking
- [ ] Fix existing bugs
- [x] Establish performance benchmarks
- [x] Run all existing tests

## Phase 2 — Professional visual overhaul

- [ ] Redesign the homepage
- [x] Improve navigation
- [ ] Improve game library cards
- [x] Improve typography and spacing
- [x] Improve mobile navigation
- [ ] Create consistent loading screens
- [x] Add smooth page transitions
- [ ] Improve settings menus
- [x] Improve victory and defeat screens
- [ ] Remove inconsistent or unfinished visual elements
- [ ] Eliminate unnecessary scrolling during gameplay
- [ ] Maintain Electric Violet (#8F00FF) and premium black styling
- [x] Preserve Boer branding
- [ ] Avoid emojis in the interface

## Phase 3 — Advanced 3D graphics

- [ ] Improve all 23 existing game experiences
- [x] Improve lighting
- [x] Add configurable shadows
- [ ] Improve material quality
- [ ] Add original textures
- [ ] Improve 3D chess models
- [ ] Improve Battleship game models
- [ ] Improve UNO card designs
- [ ] Add animated card dealing
- [ ] Add animated card placement
- [ ] Add animated board pieces
- [ ] Add smooth camera transitions
- [ ] Add optional particle effects
- [ ] Add victory animations
- [ ] Add improved sound effects
- [ ] Add optional ambient music
- [x] Preserve accessible 2D alternatives

## Phase 4 — Immersive multiplayer world

- [ ] Expand the walkable arcade
- [ ] Create multiple connected rooms
- [ ] Add interactive doors
- [ ] Add game cabinets
- [ ] Add interactive seating
- [ ] Add customizable game tables
- [ ] Add lounge areas
- [ ] Improve avatar movement
- [ ] Add walking and sitting animations
- [ ] Improve camera collision
- [ ] Add avatar collision
- [ ] Improve mobile movement controls
- [ ] Add game invitations inside the lobby
- [ ] Add smooth transitions into matches
- [ ] Improve spectator experiences
- [ ] Synchronize multiplayer interactions

## Phase 5 — Avatar customization

- [ ] Create original customizable 3D avatars
- [ ] Add hairstyle options
- [ ] Add hats
- [ ] Add shirts
- [ ] Add trousers
- [ ] Add shoes
- [ ] Add accessories
- [ ] Add clothing color customization
- [ ] Add avatar previews
- [ ] Add saved outfits
- [ ] Synchronize equipped cosmetics
- [ ] Create an avatar customization interface

## Phase 6 — Personalized arcade rooms

- [ ] Allow customization of private arcade rooms
- [ ] Add wall colors
- [ ] Add flooring options
- [ ] Add lighting customization
- [ ] Add furniture placement
- [ ] Add decorative items
- [ ] Add custom game tables
- [ ] Add room presets
- [ ] Add room previews
- [ ] Save room configurations
- [ ] Synchronize configurations with invited players
- [ ] Enforce room ownership permissions

## Phase 7 — Item shop and progression

- [ ] Improve the existing cosmetic shop
- [ ] Improve inventory management
- [ ] Add cosmetic previews
- [ ] Add avatar clothing
- [ ] Add table finishes
- [ ] Add board themes
- [ ] Add card themes
- [ ] Add room decorations
- [ ] Add profile backgrounds
- [ ] Add player titles
- [ ] Add victory animations
- [ ] Expand achievements
- [ ] Expand player levels
- [ ] Improve XP balancing
- [ ] Add optional daily free rewards without missed-day penalties
- [ ] Prevent currency duplication
- [ ] Prevent unauthorized purchases

## Phase 8 — Social features

- [ ] Improve player profiles
- [ ] Improve friend lists
- [ ] Add private friend invitations
- [ ] Add online presence controls
- [ ] Add private party invitations
- [ ] Add privacy settings
- [ ] Add blocking functionality
- [ ] Add reporting functionality
- [ ] Add moderation controls
- [ ] Protect personal information
- [ ] Keep social interactions private by default

## Phase 9 — Competitive gameplay

- [ ] Improve ranked matchmaking
- [ ] Add casual matchmaking
- [ ] Add skill-based ratings
- [ ] Add private tournaments
- [ ] Add tournament brackets
- [ ] Add optional leaderboards
- [ ] Add match history
- [ ] Add game replay where practical
- [ ] Add rematch options
- [ ] Prevent fraudulent match results
- [ ] Prevent ranking manipulation
- [ ] Validate competitive results server-side

## Phase 10 — Advanced AI opponents

- [ ] Audit AI across all games
- [ ] Improve Easy
- [ ] Improve Medium
- [ ] Improve Hard
- [ ] Add Expert where appropriate
- [ ] Improve chess AI
- [ ] Improve checkers AI
- [ ] Improve Ultimate Tic-Tac-Toe AI
- [ ] Improve UNO AI
- [ ] Improve Battleship AI
- [ ] Improve Connect Four AI
- [ ] Improve party game AI
- [ ] Keep hidden player information out of bots
- [ ] Benchmark AI response times
- [ ] Move expensive calculations off the UI thread where appropriate

## Phase 11 — Additional games

- [ ] Evaluate and implement Pool / Billiards
- [ ] Evaluate and implement Air Hockey
- [ ] Evaluate and implement Bowling
- [ ] Evaluate and implement Table Tennis
- [ ] Evaluate and implement Foosball
- [ ] Evaluate and implement Dominoes
- [ ] Evaluate and implement Backgammon
- [ ] Evaluate and implement Ludo
- [ ] Evaluate and implement Mahjong Solitaire
- [ ] Evaluate and implement Word Guess
- [ ] Evaluate and implement Sudoku
- [ ] Evaluate and implement 2048

## Phase 12 — Multiplayer reliability

- [ ] Audit connection handling
- [ ] Improve reconnection
- [ ] Handle host disconnections
- [ ] Evaluate safe host migration
- [ ] Improve latency handling
- [ ] Prevent duplicate actions
- [ ] Prevent illegal actions
- [ ] Prevent player impersonation
- [ ] Prevent unauthorized room access
- [ ] Validate all multiplayer messages
- [ ] Test two through six players
- [ ] Test simultaneous matches
- [ ] Test spectators
- [ ] Test unstable connections
- [ ] Test private game-state isolation

## Phase 13 — Installable application

- [ ] Implement PWA support
- [ ] Add application icons
- [ ] Add installation functionality
- [ ] Add offline support for compatible solo games
- [ ] Add safe update handling
- [ ] Add cache version management
- [ ] Improve iPhone compatibility
- [ ] Improve Android compatibility
- [ ] Improve Windows compatibility
- [ ] Improve macOS compatibility
- [ ] Add optional fullscreen gameplay

## Phase 14 — Performance optimization

- [ ] Optimize GPU usage
- [ ] Optimize CPU usage
- [ ] Optimize memory usage
- [ ] Optimize asset loading
- [ ] Optimize network traffic
- [ ] Implement geometry instancing where beneficial
- [ ] Implement texture compression where appropriate
- [ ] Improve adaptive resolution
- [ ] Add automatic graphics quality
- [ ] Improve Low, Medium, High and Ultra presets
- [ ] Prevent memory leaks
- [ ] Release unused graphics resources
- [ ] Reduce background resource use
- [ ] Preserve reduced-motion settings
- [ ] Compare against the original baseline

## Phase 15 — Security

- [ ] Audit dependencies
- [ ] Fix known vulnerabilities
- [ ] Audit database permissions
- [ ] Audit row-level security
- [ ] Audit authentication tokens
- [ ] Audit input validation
- [ ] Audit multiplayer message validation
- [ ] Audit account permissions
- [ ] Audit shop transactions
- [ ] Audit leaderboard integrity
- [ ] Audit private information exposure
- [ ] Add rate limiting where appropriate
- [ ] Verify secrets are absent from commits
- [ ] Run security regression tests

## Phase 16 — Complete quality assurance

- [ ] Run every unit test
- [ ] Run every integration test
- [ ] Run every browser test
- [ ] Run every WebGL test
- [ ] Test every game
- [ ] Test every difficulty
- [ ] Test multiplayer modes
- [ ] Test all graphics presets
- [ ] Test all cosmetic categories
- [ ] Test database transactions
- [ ] Test account creation and authentication
- [ ] Test mobile portrait
- [ ] Test mobile landscape
- [ ] Test desktop
- [ ] Test keyboard accessibility
- [ ] Test reduced motion
- [ ] Capture gameplay screenshots
- [ ] Fix regressions
- [ ] Repeat testing after fixes

## Phase 17 — Release preparation

- [ ] Review every changed file
- [ ] Remove unused code
- [ ] Remove abandoned prototypes
- [ ] Remove unnecessary dependencies
- [ ] Update the README
- [ ] Update development documentation
- [ ] Update the roadmap
- [ ] Create a complete changelog
- [ ] Prepare rollback instructions
- [ ] Prepare deployment instructions
- [ ] Verify GitHub Actions results
- [ ] Update draft PR #2
- [ ] Confirm production remains unchanged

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
