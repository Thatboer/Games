# Development log

## 2026-12-15 — Strict Connect Four slice
- Continued on the existing claude-arcade-rebuild branch, based at 254de61, whose parent is the 4.0 development commit a0ce225.
- Baseline before code changes: 160 unit tests passed; npm audit reported zero vulnerabilities.
- Added strict TypeScript rules for Connect Four, gravity validation, legal columns and four-direction win detection. Added generated browser/worker output and integrated it with the existing engine and AI worker.
- Preserved the current network state shape. Added a check that rejects impossible floating-piece boards at the network view boundary.
- Added seven tests for invalid input, gravity, immutability, legal columns, win directions, adapter compatibility and invalid views.
- After changes: strict typecheck passed, all 169 unit tests passed, full browser suite passed, npm audit reported zero vulnerabilities, and browser adapter assertions passed.
- CPU benchmark recorded on Node 24.24.0, Linux x64. It is a local reference, not a physical-device comparison.
- No production settings, data, branches or deployments were modified. No game assets or external game code were added.
