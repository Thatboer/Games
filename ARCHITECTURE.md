# Architecture and migration decision

## Existing application

The app is a static site built from ordered browser scripts. The existing architecture separates deterministic rules, bot choices, player views, DOM interaction, 3D rendering, auth/profile state, social RPCs and offline caching.

| Boundary | Existing module |
| --- | --- |
| Main deterministic game rules and views | arcade-engine.js |
| Main-game AI | arcade-bots.js, arcade-bot-worker.js |
| Group-game rules and seats | party-games.js, party-lobby.js, arcade-party.js |
| Solo rules and controls | arcade-puzzles.js |
| Main UI | arcade-ui.js, index.html |
| Optional 3D scenes | arcade-3d.js |
| Auth and profile | arcade-auth.js, arcade-profile.js |
| Social and economy data | arcade-social.js, arcade-social.sql |
| Offline shell | manifest.webmanifest, arcade-pwa.js, arcade-sw.js |

## Incremental typed core

src/core/contracts.ts defines the shared deterministic-game interface. src/core/connect-four.ts, src/core/classic.ts, src/core/gomoku.ts, src/core/reversi.ts, src/core/ultimate.ts, src/core/dots.ts and src/core/checkers.ts implement it, and arcade-connect-four.js is generated browser-compatible output for all seven modules. arcade-engine.js routes all seven games through typed rules and validates their board snapshots at network-view boundaries. Serialized state formats remain unchanged, retaining existing UI, 3D and networking adapters. The bot worker imports the same generated bundle before its adapter.

This slice tests whether strict types and generated browser scripts fit the current static hosting setup. It does not justify a wholesale React, Vite, server or bundler migration. Preserve 2D fallback and player-specific views as additional engines migrate.

## Invariants

- Rules decide valid actions and outcomes. Rendering cannot award wins.
- Public and player-specific views must not expose hidden hands, fleets, choices or answers.
- Casual peer-hosted sessions are not trusted ranked results.
- Guest play and offline solo games remain available.
- Public-shell caching excludes auth tokens and private account responses.
- Existing storage keys, redirects and database contracts require compatibility tests before changes.
