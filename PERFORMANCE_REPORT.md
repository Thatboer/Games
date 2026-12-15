# Performance report

## Local CPU reference

Recorded with npm run benchmark on Node v24.24.0, Linux x64. Values are p50 and p95 milliseconds for one hard AI opening move unless noted. These are CPU measurements and do not represent browser frame rate or physical hardware performance.

| Game | p50 | p95 |
| --- | ---: | ---: |
| Classic | 6.57 ms | 8.53 ms |
| Ultimate | 20.22 ms | 22.62 ms |
| Connect Four | 7.41 ms | 9.84 ms |
| Chess | 21.24 ms | 27.84 ms |
| Checkers | 4.62 ms | 5.86 ms |
| Reversi | 0.28 ms | 0.52 ms |
| Golf | 0.26 ms | 0.91 ms |
| Snake seeded decisions | 0.0222 ms | 0.0249 ms |

This run establishes a local reference after the typed Connect Four adapter. It is not a before/after speed claim. Software WebGL confirms rendering functionality only. Hardware GPU, mobile memory and network measurements remain open.
