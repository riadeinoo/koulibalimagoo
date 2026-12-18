# Kora development handoff

This is the source export of the private Casablanca football site at commit 9d746b405cf50c6980a6cfe13291ca23369472c4. The repository is a local copy. Editing it will not update the hosted site. No hosted secrets, production user data, Git credentials or dependency folders are included. Keep the project private. The terms include the operator's contact email.

## First local run

Use Node.js 24 LTS and npm. Open the directory containing package.json. Read README.md for the underlying Vinext starter. The portable profile is selected by default. No separate Sites plugin is required for local development.

1. Run `npm ci` and `node tests.mjs` from this directory. Tests use an isolated in-memory SQLite database.
2. Run `npm run build` to generate dist/server/wrangler.json.
3. For a fresh local database, run the following once for each SQL migration under drizzle in numeric order. Substitute the actual filename for FILE.sql. Never replay an applied migration. Use local storage only.

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/FILE.sql
```

4. Run `npm run dev` and open the printed loopback URL. Local sign-in is simulated. See README.md for local identity. If needed for local admin testing, use the local mock email as KORA_ADMIN in an ignored .dev.vars file. Production secrets and the hosted database are separate. Never mark a real user verified for testing. Use tests.mjs for multi-user scenarios.
5. Before finishing a change, run the tests and build, and check the affected screens. Keep Git commits small. Do not publish or change live access without the owner's instruction.

## Product context

The main goal is helping people in Morocco join football without an existing group of friends. The current pilot is private, Casablanca only and 18+. Keep English, French and right-to-left Arabic aligned. The original long-term goal includes youth football and a mobile app. Minors remain excluded until safeguarding and legal requirements have been addressed.

- app/page.jsx contains match discovery, lobbies, profile, skill chart, maps and organizer tools. app/Growth.jsx contains the homepage, onboarding and organizer metrics. app/Terms.jsx is the private draft for legal review.
- app/api/route.js handles identity. app/api/logic.mjs owns server-side checks, team balance, attendance, chat moderation, scores and reviews. db/schema.ts and drizzle hold the database schema and migrations.
- Preserve manual Moroccan national ID verification for creating or joining games, including the owner. No card numbers or photos are collected. This is not a government registry integration. Owner verification needs a separate approved adult account.
- Preserve the one-active-lobby rule, score and teammate rating requirement, moderated group chat, report and suspension flows, and venue confirmation. No real platform fees are collected.
- Before public launch, address the operator's legal details, privacy formalities, real venue arrangements and multi-account testing. Do not seed fake listings into production.
