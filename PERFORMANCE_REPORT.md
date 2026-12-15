# Performance report

## Local CPU reference

Recorded with npm run benchmark on Node v24.24.0, Linux x64. Values are p50 and p95 milliseconds for one hard AI opening move unless noted. These are CPU measurements and do not represent browser frame rate or physical hardware performance.

| Game | p50 | p95 |
| --- | ---: | ---: |
| Classic | 6.77 ms | 8.75 ms |
| Ultimate | 19.83 ms | 29.05 ms |
| Connect Four | 7.19 ms | 11.17 ms |
| Chess | 20.81 ms | 21.66 ms |
| Checkers | 4.39 ms | 5.19 ms |
| Reversi | 0.31 ms | 0.56 ms |
| Golf | 0.25 ms | 0.56 ms |
| Snake seeded decisions | 0.0226 ms | 0.0302 ms |

This run establishes a local reference after the typed Connect Four, Classic Tic-Tac-Toe and Gomoku adapters. It is not a before/after speed claim. Software WebGL confirms rendering functionality only. Hardware GPU, mobile memory and network measurements remain open.
