# Security report

## Verified in this checkpoint
- Locked npm dependencies pass npm audit --audit-level=low with zero findings.
- The typed Connect Four engine rejects malformed boards and floating pieces. Classic Tic-Tac-Toe, Gomoku, Reversi and Ultimate Tic-Tac-Toe validate board shape and legal move placement. Existing state-view validation applies those checks before accepting their public boards.
- Existing and new tests pass for private player views across the rules suite. Browser party transport remains simulated.

## Open review
A complete review of auth token lifecycle, Supabase grants/RLS, input boundaries for every game, PeerJS identity and admission, account isolation, ranking integrity, request budgets, private profile exposure and service-worker behavior is not complete. Browser tests use mock auth and transport. Do not use production credentials or data to close these items.
