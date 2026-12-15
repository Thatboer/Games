# Claude rebuild checkpoint
Prepared on the dedicated claude-arcade-rebuild branch from a0ce2255f54a72067fa0305a015627064ea47125. This commit adds instructions only, no implementation changes.

Known historical baseline: 3.5 compatibility release at 8f820791022ed5c54800104bb39d695136b63e55 passed 160 unit tests and full CI run 49059069672. Existing development checklist previously counted 177/237; roadmap prose contains older checkpoint counts. Recount and verify actual HEAD. Browser account and multiplayer tests use mocks; isolated PostgreSQL does not establish live production compatibility. Existing production database and production branch are not to be modified.

Next: read CLAUDE.md, REBUILD_BRIEF.md, REBUILD_ROADMAP.md, ROADMAP.md, FINAL_REPORT.md, README.md; inspect registry and workflow. Run baseline tests, create feature matrix, choose minimal typed architecture and implement/test Connect Four vertical slice. Record exact commit, command output, failures, blockers and next task here before ending each session.

Claude GitHub authorization/network setup remains user-side; no Claude execution has been started by this documentation commit.
