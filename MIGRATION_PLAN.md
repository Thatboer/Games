# Migration plan

The first seven engine slices are additive. They preserve existing network/player state shapes and local save formats. arcade-connect-four.js is generated from src/core/contracts.ts, src/core/connect-four.ts, src/core/classic.ts, src/core/gomoku.ts, src/core/reversi.ts, src/core/ultimate.ts, src/core/dots.ts and src/core/checkers.ts by npm run build:core. npm test and npm run test:browser rebuild it before running.

No database migration or account-storage migration is proposed. Future schema or storage changes require an isolated fixture, explicit compatibility coverage, rollback steps and no production access.
