# Boer Arcade

A free, static browser arcade with 15 games. Play against a computer, play locally with a friend, or use a private online room.

## Play
- Select Against computer (default) or Local two-player, choose a difficulty, and open any game.
- To play online, create a private room and share its six-character code or invite link. Codes ignore case and omit I, O, 0 and 1. Older 16-character codes still work on the updated site. Short codes are easier to guess than the old codes, so share them only with trusted players; they are not authentication. The host can switch games without a new invitation.
- Keep the host tab open during online matches.

## Computer opponents
Classic Tic-Tac-Toe uses search; Ultimate, Connect Four, Gomoku, Reversi, Checkers and Dots & Boxes use game-specific scoring and lookahead. Chess uses the BSD-2-Clause-licensed chess.js 1.4.0 rules library and bounded material-based search. Battleship uses movable five-ship fleets on 10×10 grids, drag-and-drop or tap placement, rotation, fleet locks, hidden opposing positions and sunk-ship reveals. Its computer uses only public shot results and revealed sunk ships. Pong tracks the ball with limited speed; Snake searches safe spaces; Mini Golf evaluates putts; Reaction Duel simulates a reaction delay. Draw & Guess progressively reveals one of 12 computer-generated sketches for the human to identify; it does not recognize human drawings. Easy, Medium and Hard adjust search, randomness, timing, or controls depending on the game.

## Hosting
Publish the main branch root using GitHub Pages. No build step, paid API, or game database is required. For local testing, serve this directory using a static HTTP server.

PeerJS and chess.js are loaded from external CDNs. Online rooms require PeerJS cloud signaling and WebRTC connectivity. Restricted networks may prevent connection. Share invitations only with people you know. The host is authoritative, not a trusted competitive anti-cheat server.

## Files
- index.html, arcade.css: interface and styling
- arcade-engine.js: game rules
- arcade-bots.js: computer opponents
- arcade-ui.js: interactions and multiplayer
- tictactoe.html, engine.js: original Tic-Tac-Toe preserved for existing invites

## Verification
Run `npm ci --ignore-scripts`, `npm test`, and `npx playwright install chromium && npm run test:browser`. CI runs both suites. The reference suite checks every legal Tic-Tac-Toe outcome, standard opening move-tree counts for chess, English checkers and Reversi, and completed game simulations.

### Rule references and dependencies
- Chess rules: [chess.js 1.4.0](https://github.com/jhlywa/chess.js), BSD-2-Clause. The arcade automatically declares claimable threefold and fifty-move draws; its computer search is not Stockfish.
- English checkers: [WCDF rules](https://wcdf.net/rules/rules_of_checkers_english.pdf), [CheckerBoard reference counts](https://checker-board.blogspot.com/2009/02/perft-for-checkers.html). Arcade repetition and no-progress draws are automatic.
- Reversi: [World Othello Federation](https://www.worldothello.org/about/about-othello/othello-rules/official-rules/english), [OEIS A124004](https://oeis.org/A124004).
- Connect Four and Battleship: [Connect Four](https://instructions.hasbro.com/en-us/instruction/connect-4-game-instructions) and [Battleship](https://instructions.hasbro.com/en-us/instruction/Battleship-Classic-Board-Game-Strategy-Game) published rules. Battleship uses single-shot turns and reveals identities/positions of sunk ships; it does not announce the ship name on individual hits.
- Ultimate Tic-Tac-Toe uses the closed-board variant. Gomoku is freestyle (five or more in a row, no Renju restrictions). Pong, Snake Duel, Draw & Guess, Mini Golf and Reaction Duel use the arcade's documented custom rules.

Browser tests check desktop and mobile viewport rendering and interactions; real-device Safari and cross-network multiplayer remain separate verification tasks.

## Accounts and cloud records
The site uses Supabase email/password authentication with the public publishable key. Guest play remains local. Signed-in game records, favorites and preferences are synchronized through an append-only event table with row-level security and duplicate event protection. Scores are client-reported, not trusted competitive leaderboard data. Email verification and password recovery delivery require an appropriate SMTP setup; the default service is restricted to organization team addresses. Set the Auth Site URL to https://thatboer.github.io/Games/ and allow that redirect. Never publish a secret key. Browser tests intentionally simulate service failure, and auth unit tests mock the provider; real email delivery is not verified.

### Social sign-in
Google and GitHub sign-in use Supabase OAuth, not SMTP. The buttons are enabled only if the project's public Auth settings report that the respective provider is enabled. Register an OAuth application with the provider, set its callback to https://hvdufzjrvytjiickffkz.supabase.co/auth/v1/callback, and configure its client ID and secret in the Supabase Authentication > Sign In / Providers dashboard. Never put the client secret in GitHub or frontend code. The app returns players to the deployment that started sign-in. Allowlist https://thatboer.github.io/Games/ for production and the exact staging URL in the staging project's Auth redirect settings. Actual provider credentials and successful interactive sign-in must be verified separately. Email/password and guest accounts remain independent of this change.

The account dialog prioritizes Google and GitHub, with an explicit guest option and a collapsed sign-in form for existing email/password users. Email registration is no longer offered in the interface while SMTP remains unreliable. Provider activation and security settings are unchanged by the UI. Browser tests simulate provider availability and verify both OAuth redirect requests, not a real third-party login.

The shared springbok mark in `boer-logo.svg` is adapted from the supplied BoerGPT logo artwork. Display branding is separate from existing storage keys, PeerJS room prefixes, Supabase account records and OAuth application credentials, which are preserved for compatibility.

After a win, loss or draw, New Game starts another round of the same game while preserving the session score. In online rooms either player may request a rematch; the host validates the completed round identifier and starts it for both players.

Game pages use the available dynamic viewport height with compact score and room controls, height-aware boards, and a landscape layout for short screens. The library remains scrollable; optional help opens independently of the board. Browser checks verify vertical fit at representative desktop, phone and landscape sizes.

## 2.0 redesign candidate

The `frontend-redesign` branch ports the supplied self-contained design prototype's black/violet palette, split hero and online panel, compact real statistics, card artwork sizing, favorites, mobile account layout, and board-fitting presentation. Existing engine, OAuth and PeerJS code paths, original game illustrations, storage identifiers and the springbok logo are retained. Prototype demo state and artificial statistics are deliberately excluded. This branch requires review and successful automated checks before publishing.

## Arcade account and cosmetics
The account hub offers generated private aliases, inventory, six website themes, four avatars, and a free 50-coin daily claim (UTC, no streaks). New accounts start at 100 cosmetic coins. No cash purchases, wagers, loot boxes, trading or gameplay advantages. `arcade-social.sql` defines the additive private database schema and authenticated RPC. Coin prices and ownership are server-validated. Friends use expiring single-use invites, with blocking and no messaging or public user search. Ranked Tic-Tac-Toe and Connect Four validate turns and results in the database; repeated pairings within 15 minutes are unrated. Leaderboards are opt-in. `arcade-social-test.sql` is for rollback-only test transactions. Casual peer-hosted rounds are not ranked. UNO is the classic four-color 108-card game with automatic UNO calls, direct Wild Draw Four legality enforcement, and no stacking; Foono code and assets are not used.

## 3D arcade (3.2 development branch)

Choose **3D view** in the game header. The preference is saved locally, so returning players keep their selected view. The original 2D games remain available and are the first-visit default.

| 3D view | Interaction |
| --- | --- |
| Connect Four | Select a column using the model or numbered controls; falling discs animate. |
| Battleship | Move and rotate game tokens, select grid coordinates, lock your fleet and choose targets; only visible fleet state is rendered. |
| Classic Tic-Tac-Toe | Select an empty square on the model or with the accessible square selector. |
| Ultimate Tic-Tac-Toe | Active board and legal squares are highlighted; claimed boards display their winning mark. |
| Chess | Distinct procedural pieces, selected-piece and legal-square highlights, accessible move selection and pawn promotion. |
| Checkers | Select a legal piece and destination; crowned pieces and mandatory captures follow the original engine. |
| UNO | Three-dimensional deck, discard, seat markers, visible hand cards and the original card/color controls. Supports the same 2–6-player modes. Hidden hands are never sent to the renderer. |
| Gomoku | Place polished stones on a 15×15 intersection grid. |
| Reversi | Legal squares are marked and scores reflect the original flipping engine. |
| Dots & Boxes | Select empty edges and see completed boxes in player colors. |
| Mini Golf | Tap the projected course to aim and putt. The table shows each ball and the cup. |
| Pong | Move the paddle over the court or use the existing keyboard controls. |
| Snake Duel | Steer with the direction buttons or keyboard. The board shows each snake, food and the current score. |
| Draw & Guess | Sketch directly on the projected board. Guessing and turn privacy use the existing controls. |
| Reaction Duel | The table signal changes with the round. Use the labeled controls to start and react. |
| Party lobby | Use Walk for third-person view, First person for a closer view, and Overview to return. Move with arrows, WASD or the direction buttons. The host can select games from cabinets or the menu. |

Choose Theme, Walnut, Slate, Onyx or Brass for the table finish. These free, local-only finishes don't grant account items or affect competitive game rules. Theme uses the current arcade accent. Camera presets and quality settings work across the 3D scenes. Drag board games to orbit within safe viewing limits. Pong, Draw & Guess and Mini Golf reserve pointer input for play. Tap or click to play. Rendering is on demand, not a continuous animation loop. Reduced-motion preferences disable disc animations. The real-time tables reuse their scene meshes between moves. Snake segments use instanced rendering. Pixel density is capped, and the renderer releases GPU resources on game changes. Module or WebGL failures leave the original controls available in 2D.

Three.js r180 is loaded only when needed (MIT license). All geometry and card illustrations are original procedural assets. Existing game engines, private views, room permissions, score logic, account storage, ranked validation and party networking remain authoritative; no new backend or paid service is required.

### Development checks

- `npm test` runs the existing engine, authentication, UNO and party regression suites.
- `npm run test:browser` runs the standard UI suite, mock six-tab multiplayer suite and pinned real-WebGL suite.
- WebGL tests exercise all fifteen game views at desktop, 390px, 320px and landscape sizes, including game actions, pointer picking, camera orbit, rematches, table finishes, private state and dependency failure fallback.
- The six-tab party browser test exercises movement in both directions, keyboard Pong, reconnect, spectator state, duplicate drawing actions, CPU guesses and private UNO and Draw & Guess views using a mock transport.
- The tests use Chromium with software WebGL. Physical-device Safari, GPU performance and cross-network WebRTC require separate verification.

### Boer Arcade roadmap

- [x] All 15 library games have switchable 3D and 2D views, with desktop and mobile viewport regression coverage.
- [x] Private parties have an overview and step-based third-person and first-person movement. Guests receive the other players' positions and chosen outfit colors. The existing menu remains available.
- [x] Party host rejects replayed sequenced actions and binds lobby updates to the sender's assigned seat. Older clients can still send actions without sequence numbers.
- [x] Show solo XP, levels and twelve milestones from existing records. XP is 25 per win, 20 per draw and 15 per loss. Progression is casual-only; the smaller outcome gap rewards participation, and existing records never lose XP. Each 100 XP advances one level. Existing guest and signed-in records supply progress without a database migration. XP has no effect on ranked ratings or cosmetic coins.
- [x] Guests can sit at the central table to ready up, then stand up to cancel. The host starts the round through the existing ready gate. Remote avatar movement interpolates when reduced motion is off.
- [x] All eight party variants have optional 3D views. Draw & Guess, UNO and Memory continue to render only visible player state.
- [ ] Add more cabinet interactions, seating across multiple tables and lobby-to-game camera transitions.
- [ ] Improve original models, lighting and shadows, card and victory animations, audio and slow-device performance. Measure performance on physical devices.
- [ ] Expand cosmetics, including card designs, board skins, titles and room themes. Extend profiles, ranked coverage, achievements and match history.
- [x] Party computer difficulty changes Reaction Rush timing, Mini Golf Party search, Snake Arena steering and Pong Doubles tracking.
- [x] Medium and Hard Memory opponents use observed, publicly revealed tiles.
- [ ] Improve computer trivia and drawing guesses.
- [ ] Verify the authentication and cosmetic economy against a staging Supabase project. Run real cross-network sessions, including reconnects and latency checks, and test physical iPhone and Android devices.

Keep changes on the development branch until its checks pass. No production publish is implied by a development commit.

## 4.0 development checkpoint

The [development branch](https://github.com/Thatboer/Games/tree/arcade-3d) and [draft PR #2](https://github.com/Thatboer/Games/pull/2) contain the 4.0 work. See the [changelog](CHANGELOG.md), [roadmap](ROADMAP.md), and [verification report](FINAL_REPORT.md).

- **Play.** Use Graphics settings to choose a default 2D or 3D view, graphics quality, table finish, optional music, and result effects. In a supported game, use How to play to enter or exit fullscreen. Keep the original 2D board available when the 3D renderer cannot start.
- **Parties.** In a private lobby, select 3D view and choose Walk for movement controls. The host can choose the game, invite friends, adjust the room, and start once the active seats are ready. Extra seats can see the Classic and Connect Four boards and public round status. Hands, fleets, secret choices, and drawing answers stay out of the spectator packet.
- **Local collection.** The offline library includes 2048, Sudoku, Word Guess, Mahjong Solitaire, Draw Dominoes, Ludo, Backgammon, Ten-pin Bowling, Pool Practice, Air Hockey, Table Tennis, and Foosball. The local collection uses arcade rules and supports keyboard or touch where applicable.
- **Accounts.** Use earned Arcade Coins to unlock optional cosmetics. Daily claims reset on UTC dates without streak penalties. Friend presence, party inbox invitations, and leaderboard listing have opt-in controls. Casual matchmaking and consent-based rematches leave ratings alone. Reports need an operational review process.
- **Install.** On compatible desktop and Android browsers, open Graphics settings and use Install arcade when offered. In Safari on iPhone or iPad, choose Share → Add to Home Screen. The PWA stores the public shell. Accounts, network games, and uncached dependencies require a connection.

### Verify a release candidate

Run these commands from the repository root in a development checkout. Use the isolated [GitHub Actions workflow](.github/workflows/tests.yml) for the clean and prior-schema PostgreSQL tests.

```text
npm ci --ignore-scripts --no-audit --no-fund
npm test
npx playwright install chromium
npm run test:browser
npm run benchmark
```

The browser scripts serve the checkout on loopback, stub authentication and peer transport, and save images under `browser-screenshots/`. The benchmark measures CPU-side opening decisions. Review the roadmap for device, cross-network, and live staging checks before promoting the candidate.

### Stage, publish, and roll back

1. Pin a green development commit and save its test run and screenshot artifact. Test it on a separate preview origin or locally, with a separate staging Supabase project if one is available. Check sign-in, wallet and profile isolation, private matchmaking, reconnect, and offline/online behavior. Keep the production URL and credentials out of the preview.
2. For a fresh staging database use `arcade-social.sql`. For the supported prior staging schema use `arcade-social-upgrade-4.sql`. Rehearse the upgrade against a disposable copy and keep the pre-upgrade backup. Apply only the script matching the database state.
3. After explicit release approval, use the reviewed PR and existing Pages publish flow. Record the deployed commit and verify the public home, account hub, a 2D and 3D game, and PWA update. Bump the service-worker version for changed public assets.
4. For a frontend rollback, republish the last known good artifact or revert the release through the normal reviewed branch process. Publish a new service-worker version with the rollback so installed clients can discover it. For a failed data migration, stop the release and follow the separately approved restore procedure using the verified backup. Keep earned balances, game history, and user data intact.

### Party recovery and trust boundaries
The host owns the round. Hosts can lock new admissions without removing existing seats or blocking valid reconnects. A six-character invite code is a bearer credential, not account identity. Share it privately. A deliberate host exit sends a best-effort closure notification; unexpected network loss uses bounded reconnection attempts. Automatic host migration is intentionally not implemented: copying authoritative private hands, decks or fleets to another player would compromise fairness. A future trusted server or a new consensual round is needed for safe migration. Peer rooms are casual only; ranked moves and results are validated by the database RPC.
