# ThatBoer Arcade

A free, static browser arcade with 14 games. Play against a computer, play locally with a friend, or use a private online room.

## Play
- Select Against computer (default) or Local two-player, choose a difficulty, and open any game.
- To play online, create a private room and share the invite. The host can switch games without a new invitation.
- Keep the host tab open during online matches.

## Computer opponents
Classic Tic-Tac-Toe uses search; Ultimate, Connect Four, Gomoku, Reversi, Checkers and Dots & Boxes use game-specific scoring and lookahead. Chess uses chess.js and bounded material-based search. Battleship uses movable four-ship fleets, drag-and-drop or tap placement, rotation, fleet locks, hidden opposing positions and sunk-ship reveals. Its computer searches around known hits without reading the hidden fleet. Pong tracks the ball with limited speed; Snake searches safe spaces; Mini Golf evaluates putts; Reaction Duel simulates a reaction delay. Draw & Guess progressively reveals one of 12 computer-generated sketches for the human to identify; it does not recognize human drawings. Easy, Medium and Hard adjust search, randomness, timing, or controls depending on the game.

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
Install the pinned chess.js test dependency with `npm install --ignore-scripts` and run `npm test`. The test suite covers all 14 engines, chess legal moves and checkmate, computer opponents at all three difficulties, fleet secrecy and placement, and simulated solo UI and local handoffs. GitHub Actions runs the suite on pushes and pull requests. Simulated UI checks are not a substitute for real browser, touch-device and cross-network multiplayer tests.
