# Boer Arcade: agent instructions

Read REBUILD_BRIEF.md, REBUILD_ROADMAP.md, CURRENT_CHECKPOINT.md, ROADMAP.md, FINAL_REPORT.md and README.md before significant edits. The first three are the rebuild specification; the existing documents are historical evidence, not proof of current completeness.

- Work on claude-arcade-rebuild or an isolated Claude-owned child branch from it. Never push to main, arcade-3d, release-3.5 or the backup branch. Open a separate draft PR targeting main for review only; never merge or deploy.
- Additional project budget $0; respect provider limits. No paid dependencies/services, trials, secrets or production Supabase writes. Use local/disposable fixtures only. No other projects.
- Preserve all working games, rules, existing account data and compatibility. Preserve guest play, original springbok identity, Electric Violet #8F00FF and premium black styling. No emoji UI, fake metrics, watermarks, or unnecessary gameplay scrolling.
- Reuse existing code and verified open-source components where better; inspect source, license, maintenance, vulnerabilities and compatibility. Record pinned versions and licenses in THIRD_PARTY_NOTICES.md. Never copy proprietary code/art.
- Make small independently testable vertical slices; parallelize non-overlapping work. Establish baseline once, then implement, test, repair, commit and proceed. No repeated audits of unchanged code, no stopping at planning or prototypes.
- Never weaken tests or protections to pass. Distinguish mock/isolated tests from real services and device measurements. Keep hidden state out of unauthorized client views and AI inputs. Treat peer-hosted play as casual, not trusted competitive.
- Preserve original tests and run npm ci --ignore-scripts, npm test, npx playwright install chromium, npm run test:browser, npm run benchmark as appropriate; inspect actual scripts and CI first. Use staged PostgreSQL fixtures, never production.
- Maintain CURRENT_CHECKPOINT.md with commit, exact commands/results, verified checklist and next task. Record architecture decisions, changes, licensing, migration, rollback and security findings. Do not claim full completion without evidence.
- Only request user input for actual credentials/authorization or irreversible decisions; skip external blockers and continue feasible work. No access-control bypass or secrets in git.
