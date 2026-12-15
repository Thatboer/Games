# Deployment guide

This branch is development-only and has not been deployed. The app remains a static site. The generated Connect Four browser script is committed beside its TypeScript source, so the current hosting workflow does not require a runtime compiler.

For review, run npm ci --ignore-scripts --no-audit --no-fund, npm test, npm run test:browser, npm run benchmark and npm audit --audit-level=low. Inspect the changed source and generated output together. Use a separate preview origin for any manual auth or network testing. Do not include production secrets in the static site. Publishing requires a separate release decision.

## Report review

Apply `arcade-moderation.sql` after the social schema or upgrade in the test or staging database. From a database-admin session, run `select * from arcade_social.pending_reports();` to review up to 100 pending reports, oldest first. Record a decision with `select arcade_social.review_report('<report-id>'::uuid, 'reviewed');` or use `'dismissed'`. A false result means the report is no longer pending. The decision and database role are recorded together. These controls are for report triage. Any player sanctions still require a separate process.

## Staging release checks

Use the same draft build on two devices, one on Wi-Fi and one on cellular. Join a duel from an invite link and play a move from each device. Repeat with a party. Switch apps or briefly disconnect a guest, then check that rejoining restores the correct seat and game state. Repeat on iPhone Safari and Android Chrome. In a separate Supabase project, allowlist the staging redirect, sign in with two test accounts, and verify each account sees only its own saved activity after signing out and back in.
