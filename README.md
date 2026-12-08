# Games — Tic-Tac-Toe

Classic and Ultimate Tic-Tac-Toe, with local, AI and private online play.

## Play
- Choose Classic (3×3) or Ultimate (nine 3×3 boards).
- Local two-player mode or AI on easy, medium or hard. Hard Classic uses minimax; hard Ultimate uses a two-ply heuristic.
- For online play, create a room and share the invitation with a friend. The host plays X, the guest O. Both must agree to an online rematch.
- Keep the host tab open. A disconnected guest can reconnect from the same browser tab. Closing or reloading the host ends the room.

## Publish
For GitHub Free, Pages requires a public repository. If you want the source to be public, change visibility in Settings → General → Danger Zone. Go to Settings → Pages, select Deploy from a branch, main, /(root), and Save. GitHub will display the published URL. Eligible paid plans support private source repositories.

No build step or API keys. To run locally, serve the directory using a static HTTP server, for example python -m http.server 8000.

## Networking and limitations
PeerJS 1.5.5 is loaded from jsDelivr; free PeerJS Cloud signaling establishes a WebRTC data connection. No registration, public matchmaking, chat, or game database. Share rooms only with people you know. Direct WebRTC connections can reveal network addresses to the other peer. Some restricted networks require a TURN relay; free connectivity is not guaranteed.

The host validates move sequence, turn order, and legality. The guest replays the move history to verify positions. This is not a competitive anti-cheat system; a modified host client could cheat. Room data stays in the host's running browser session.

## Files
- index.html — interface and multiplayer
- engine.js — rules and AI
- test.js — Node rule tests

Run node test.js for automated tests. Live two-browser multiplayer needs verification after publication.


## ThatBoer Arcade
The homepage now contains 14 game modes. Private rooms use the same invitation for every arcade game. The host selects the game and starts new rounds; both players can participate. All new modes currently support two players, not four or eight. Original Tic-Tac-Toe with AI is preserved at `tictactoe.html`.

Chess uses chess.js 0.10.3 from cdnjs. The new arcade's engine tests cover game rules and randomized games; full browser and cross-network multiplayer testing is still required. Pong and Snake are host-simulated. Battleship uses auto-arranged fleets. Mini Golf has a simple one-hole course. Reaction times are affected by latency. Draw & Guess is two-player with a built-in word list. Checkers has forced captures and no automatic repetition draw. No server or paid services are required, but PeerJS connectivity depends on external signaling and network conditions.
