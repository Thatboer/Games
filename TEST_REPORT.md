# Test report

## Current rebuild checkpoint

| Check | Result | Limits |
| --- | --- | --- |
| npm run typecheck | Passed, strict TypeScript | Covers shared contracts plus Connect Four, Classic Tic-Tac-Toe, Gomoku, Reversi and Ultimate Tic-Tac-Toe |
| npm test | Passed, 183 tests, 0 failures | Includes ten Connect Four tests, three each for Classic Tic-Tac-Toe, Gomoku, Reversi and Ultimate Tic-Tac-Toe, plus ten Connect Four tests, plus 100 randomized game simulations |
| npm run test:browser | Passed | Chromium software WebGL. All five typed games run through the solo AI worker, and all five typed games pass browser adapter checks. Six-tab party transport and account RPCs are mocked |
| node browser-check.cjs | Passed with explicit typed Connect Four, Classic Tic-Tac-Toe, Gomoku, Reversi and Ultimate Tic-Tac-Toe browser-adapter assertions | Responsive launches at 1440, 390, 320, 430, 844, 912, 1366 and 1920 pixels. Account actions are mocked |
| npm audit --audit-level=low | Passed, zero vulnerabilities | Locked npm graph only |
| npm run benchmark | Passed | CPU decision timing on Node 24.24.0 Linux x64 |

The browser suite also exercised 3D software-WebGL at 1440×900, 390×844, 320×740 and 844×390, UNO animation, 2D fallback, PWA/offline behavior, solo games and mock party flows.

## Not established by these tests

Live Supabase auth, production compatibility, cross-network PeerJS/WebRTC reliability, physical-device behavior, hardware GPU frame rate, simultaneous real matches, and a fresh isolated PostgreSQL run were not performed in this checkpoint. Existing CI reports are historical evidence for their own commits.

## Visual refinement verification
- Homepage refinements are CSS-only and preserve game rules and DOM behavior.
- `npm test`: 183 passed, 0 failed.
- `npm run test:browser`: passed all browser scripts. Main game launches passed at 1440, 390, 320, 430, 844, 912, 1366 and 1920 pixels. Party, 3D, PWA and solo-game suites passed.
- Fresh screenshots: `browser-screenshots/home-desktop-polished.png` and `browser-screenshots/home-mobile-polished.png`.
- An initial test run caught a conflict between horizontal mobile filter scrolling and the existing fully-visible-filter assertion. The filters remain wrapped and all tests pass.
