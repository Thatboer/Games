# Performance report

## Local CPU reference

Recorded with npm run benchmark on Node v24.24.0, Linux x64. Values are p50 and p95 milliseconds for one hard AI opening move unless noted. These are CPU measurements and do not represent browser frame rate or physical hardware performance.

| Game | p50 | p95 |
| --- | ---: | ---: |
| Classic | 7.27 ms | 10.16 ms |
| Ultimate | 19.66 ms | 51.12 ms |
| Connect Four | 7.14 ms | 7.73 ms |
| Chess | 20.65 ms | 23.07 ms |
| Checkers | 4.47 ms | 7.38 ms |
| Reversi | 0.28 ms | 0.61 ms |
| Golf | 0.26 ms | 0.56 ms |
| Snake seeded decisions | 0.0211 ms | 0.0230 ms |

This run establishes a local reference after the typed Connect Four, Classic Tic-Tac-Toe, Gomoku and Reversi adapters. It is not a before/after speed claim. Software WebGL confirms rendering functionality only. Hardware GPU, mobile memory and network measurements remain open.
