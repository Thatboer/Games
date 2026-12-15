# Performance report

## Local CPU reference

Recorded with npm run benchmark on Node v24.24.0, Linux x64. Values are p50 and p95 milliseconds for one hard AI opening move unless noted. These are CPU measurements and do not represent browser frame rate or physical hardware performance.

| Game | p50 | p95 |
| --- | ---: | ---: |
| Classic | 6.45 ms | 8.15 ms |
| Ultimate | 19.72 ms | 23.83 ms |
| Connect Four | 7.53 ms | 8.05 ms |
| Chess | 21.20 ms | 29.08 ms |
| Checkers | 4.48 ms | 5.49 ms |
| Reversi | 0.29 ms | 0.52 ms |
| Golf | 0.25 ms | 0.64 ms |
| Snake seeded decisions | 0.0209 ms | 0.0286 ms |

This run establishes a local reference after the typed Connect Four, Classic Tic-Tac-Toe, Gomoku, Reversi and Ultimate Tic-Tac-Toe adapters. It is not a before/after speed claim. Software WebGL confirms rendering functionality only. Hardware GPU, mobile memory and network measurements remain open.
