# ThatBoer Arcade

A free, static browser arcade with 14 games. Play against a computer, play locally with a friend, or use a private online room.

## Play
- Select Against computer (default) or Local two-player, choose a difficulty, and open any game.
- To play online, create a private room and share the invite. The host can switch games without a new invitation.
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
Run `npm install --ignore-scripts`, `npm test`, and `npx playwright install chromium && npm run test:browser`. CI runs both suites. The reference suite checks every legal Tic-Tac-Toe outcome, standard opening move-tree counts for chess, English checkers and Reversi, and completed game simulations.

### Rule references and dependencies
- Chess rules: [chess.js 1.4.0](https://github.com/jhlywa/chess.js), BSD-2-Clause. The arcade automatically declares claimable threefold and fifty-move draws; its computer search is not Stockfish.
- English checkers: [WCDF rules](https://wcdf.net/rules/rules_of_checkers_english.pdf), [CheckerBoard reference counts](https://checker-board.blogspot.com/2009/02/perft-for-checkers.html). Arcade repetition and no-progress draws are automatic.
- Reversi: [World Othello Federation](https://www.worldothello.org/about/about-othello/othello-rules/official-rules/english), [OEIS A124004](https://oeis.org/A124004).
- Connect Four and Battleship: [Connect Four](https://instructions.hasbro.com/en-us/instruction/connect-4-game-instructions) and [Battleship](https://instructions.hasbro.com/en-us/instruction/Battleship-Classic-Board-Game-Strategy-Game) published rules. Battleship uses single-shot turns and reveals identities/positions of sunk ships; it does not announce the ship name on individual hits.
- Ultimate Tic-Tac-Toe uses the closed-board variant. Gomoku is freestyle (five or more in a row, no Renju restrictions). Pong, Snake Duel, Draw & Guess, Mini Golf and Reaction Duel use the arcade's documented custom rules.

Browser tests check desktop and mobile viewport rendering and interactions; real-device Safari and cross-network multiplayer remain separate verification tasks.

## Optional Google accounts

Guest play requires no account. The sign-in UI uses Firebase Authentication with Google's hosted sign-in flow. No passwords are collected by the arcade. Account records, favorites, and preferences are currently isolated by Firebase UID in browser storage; they do not sync across devices. Local records are not trusted leaderboard data. The user can sign out and resume guest play.

To activate accounts, create a Firebase project on the no-cost Spark plan, register a web app, enable Google under Authentication > Sign-in method, and add `thatboer.github.io` under Authentication > Settings > Authorized domains. Copy only the public Firebase web app configuration into `auth-config.js` instead of `null`. Never commit a service-account file, OAuth client secret, private key, or password. No database or billing is required for this integration. If Firebase is unconfigured or unavailable, guest play still works. Open the arcade in a full browser if an embedded browser blocks the Google popup. Test live login and logout after configuration; automated tests use a simulated provider and do not establish that the real Firebase project is active.
