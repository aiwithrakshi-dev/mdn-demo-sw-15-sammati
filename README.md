# Sammati

**MDN-DEMO-SW-15** · demo project by [MyDesignNexus](https://github.com/aiwithrakshi-dev)

| | |
|---|---|
| Demo number | MDN-DEMO-SW-15 |
| Live demo | https://sammati-hvleu8gu.manus.space/ |
| Prompt | https://drive.google.com/file/d/1bo1wDVg5G8iy1-3eNgyas_mdBmfETBUC/view?usp=sharing |
| Source archive | https://drive.google.com/file/d/12Xw8UhPSjnd0qg3BLxRo-y765NTwY9Sx/view?usp=sharing |
| Platform | manus.im |
| Developer | Rakshith |
| Licence | [MIT](LICENSE) |

---

# Sammati — Privacy, in order

Sammati is a partial DPDP operations workspace for Indian SMBs and startups. It has a React/Vite client, an Express/TypeScript API, Drizzle/MySQL persistence, seeded demo workspaces, hosted demo sites, a consent-banner source endpoint, and a first-pass consent hash ledger.

**Status: not production-ready and not accepted.** The current repository is a working shell with partial workflows. Most tenant domain records are still stored in one generic `sm_resources` table, several frontend controls do not have complete backend workflows, and the required browser, accessibility, click, isolation, performance, load, and deployment audits are not proven. See [`docs/VALIDATION_REVIEW.md`](docs/VALIDATION_REVIEW.md), [`docs/OUTSTANDING.md`](docs/OUTSTANDING.md), and [`docs/TEST_REPORT.md`](docs/TEST_REPORT.md).

## Setup: Manus-managed services only

Use the database, file storage, runtime secrets, and hosting that Manus provisions for this web app. Do **not** create or connect Supabase, Firebase, MongoDB Atlas, PlanetScale, Neon, a self-hosted MySQL instance, or any other external database. Do not ask an operator for a connection string or a third-party API key.

1. Install dependencies with `pnpm install`.
2. In the Manus web-app runtime, enable the built-in managed MySQL database and let Manus inject its runtime values. The application reads `DATABASE_URL`; it is not a value to invent or paste into source control.
3. Let Manus inject `MANUS_PROJECT_ID` and `MANUS_JWT_SECRET`. `MANUS_JWT_SECRET` is the managed secret used by the application for domain-separated principal hashing and AES-GCM key derivation; custom sessions instead use random database tokens. If the deployment runtime derives or rotates this value from the deployed domain, use the platform-provided value; do not derive or commit a replacement in the repository.
4. Set the deployment origin as the runtime `APP_URL` value when the Manus deployment exposes it. The origin is used by the restricted demo scanner and public-origin checks. `NODE_ENV=production` is required for production runtime behavior.
5. For a local development process connected to the Manus-managed database, use only the temporary runtime values supplied by Manus. Never commit `.env` files or secret values. `DEMO_MODE=true` enables the simulated OTP/reset displays for the seeded demo accounts.

The runtime may also expose platform values such as `MANUS_OAUTH_API_URL`, `MANUS_API_URL`, and `MANUS_API_BROWSER_KEY` for platform helpers. They are not required to create an external database. `HASH_SALT` is an optional managed secret; when absent, principal hashing falls back to `MANUS_JWT_SECRET`. `SESSION_SECRET` and `ENCRYPTION_KEY` are legacy fallbacks in the current code, not additional setup requirements when `MANUS_JWT_SECRET` is present.

The current database adapter is Drizzle with the MySQL dialect (`mysql2`). `pnpm db:migrate` applies checked-in migrations. `pnpm db:push` generates and applies a schema change, but schema changes must be reviewed before use. The current boot path performs an initial seed upgrade when a database is available; a complete, independently verified `npm run seed`/`pnpm seed` workflow is still outstanding.

## Commands

```bash
pnpm dev          # development server; honors PORT, default 3000
pnpm build        # Vite client plus bundled Express server
pnpm start        # serve the production bundle
pnpm check        # TypeScript check
pnpm test         # Vitest tests
pnpm db:migrate   # apply checked-in Drizzle migrations
pnpm db:push      # generate and apply Drizzle changes
pnpm audit:ui     # Playwright/axe audit runner; not the full required audit
pnpm lint:design  # design syntax checks, not complete token acceptance
pnpm audit:click  # scoped navigation/theme/command smoke across roles
pnpm test:api     # finite API tests; legacy seeded ledger fails
pnpm test:auth    # disposable reset/lockout checks
pnpm capture:release # screenshots and API-orchestrated flow recordings
```

The final validation record belongs in [`docs/TEST_REPORT.md`](docs/TEST_REPORT.md). Do not infer acceptance from a build, a unit-test run, or a static screen capture.

## Demo accounts and demo sites

All seven seeded accounts use password `Demo@12345` in demo mode. These are fictional demo identities, not production credentials.

| Email | Role | Company/scope |
|---|---|---|
| `owner@kiranamart.demo` | Owner | Kirana Mart |
| `privacy@kiranamart.demo` | Privacy lead / grievance officer | Kirana Mart |
| `engineer@kiranamart.demo` | Engineer | Kirana Mart |
| `legal@kiranamart.demo` | Legal reviewer | Kirana Mart |
| `owner@arogya.demo` | Owner | Arogya Labs |
| `owner@pragati.demo` | Owner | Pragati Kids |
| `admin@sammati.demo` | Platform admin | Platform-admin membership across seeded workspaces |

The three app-served demo sites are `/demo-sites/kirana-mart`, `/demo-sites/arogya-labs`, and `/demo-sites/pragati-kids`. They contain planted scanner fixtures. Their scanner, form, banner, and persistence behavior is only partially implemented and has not been accepted as a production crawler or consent deployment.

## Architecture and current persistence boundary

The intended boundary is:

- `client/`: React, TypeScript, React Router, TanStack Query/Table, shared product primitives and screen routes.
- `server/`: Express `/api/v1`, authentication, tenant checks, public routes, bounded one-page hosted sample scanner, PDF helper, and domain helpers.
- `shared/`: shared product constants and types (the complete law-pack/schema boundary is not yet realized).
- `/sdk/v1/sammati.js`: server-served vanilla banner source; a separate `sdk/` workspace is not currently present as the required standalone package.
- Manus-managed MySQL through Drizzle; Manus-managed file storage is the intended file service, but complete document/file storage is not implemented.

The deployed migration currently contains identity tables such as `sm_users`, `sm_organizations`, `sm_memberships`, `sm_sessions`, and `sm_password_resets`, plus `sm_law_packs`, `sm_obligations`, `sm_consent_events`, and `sm_audit_log`. Most tenant modules—properties, scans/findings, data map, notices, requests, processors, incidents, retention, children, safeguards, documents, activity, and similar records—are represented as `sm_resources(kind, status, data JSON)` rather than normalized domain tables with foreign keys. This generic-schema/normalized-schema gap is a major blocker: JSON-shaped records are not evidence that the required relational invariants, row ownership, or workflows are complete.

The server generally filters authenticated resource reads by `org_id`, and public lookups use organization/property identifiers in several paths. That is not a claim of complete tenant isolation: the validation review identifies missing foreign keys, broad role behavior, public lookup privacy issues, missing rate-limit/CORS proof, and cross-property/cross-organization tests that remain to be run.

## Definitions

Use these meanings consistently:

- **Data Fiduciary:** the customer company.
- **Data Principal:** the individual; for a child, the child’s parent or guardian is involved in the required consent flow.
- **Data Processor:** a vendor processing personal data for the Data Fiduciary.
- **Law pack:** a versioned, read-only library of obligations. Each entry should carry a plain-language summary, Act section or Rule, effective date, status, and checks. The seeded source label is **DPDP-2026.1**; it is a guidance summary, not legal advice.
- **Obligation status:** `Met` means evidence is attached; `Partly met`, `Not met`, and `Not applicable` require the corresponding evidence or reason. A readiness score is a weighted progress signal, never a compliance guarantee.
- **Consent record:** an append-only event (`given`, `updated`, or `withdrawn`) for one principal identifier, property, notice version, and purpose set, chained to the previous record for that property.
- **Request clock:** time since a rights request or grievance was verified. The statutory ceiling represented by this product is 90 days; each organization has a shorter internal target, default 30 days.
- **Breach clocks:** from awareness, affected individuals and the Board are to be told without delay, with a detailed Board report represented at 72 hours.

Every generated summary should say: **“Summary for guidance, not legal advice. Check the official text and your counsel.”**

## Consent ledger hashing

The current helper normalizes consent timestamps to MySQL second precision, sorts purposes in the canonical payload, and hashes the property ID, salted principal hash, event, purposes, notice version, language, channel, timestamp, and `prevHash` with SHA-256. Principal identifiers are salted and hashed; display values are masked. The public consent path uses an in-process per-property lock before selecting the latest hash and inserting the next event. `/api/v1/consents/verify` recomputes the chain and reports the first broken event it encounters.

This is **tamper evidence, not a proven append-only database**. The current schema has no database trigger/restricted writer/monotonic sequence that blocks direct update or delete, and locking is only per process, not distributed. Direct-database tamper and distributed-concurrency tests remain outstanding. The focused actual managed runtime restart comparison is recorded in docs/PERSISTENCE_RESULTS.json.

## SDK installation example (not shipped UI)

The following is documentation-only. Replace both placeholders with values from the deployed property configuration; this snippet is **not** a shipped UI snippet and is not a live origin:

```html
<script
  src="YOUR_DEPLOYED_ORIGIN/sdk/v1/sammati.js"
  data-sammati-key="YOUR_PROPERTY_PUBLIC_KEY"
  defer
></script>
```

`YOUR_DEPLOYED_ORIGIN` must be replaced with the HTTPS origin of the deployed Manus app, for example `https://privacy.example.com`, and `YOUR_PROPERTY_PUBLIC_KEY` must be replaced with the public key issued for the verified property. Do not paste a private runtime secret into a browser page. The current SDK is served by the Express route and uses a Shadow DOM, local queue, tagged-script activation, and public consent endpoints; its size, hostile-CSS, full multilingual, and complete withdrawal acceptance requirements are not yet proven.

## Law-pack versioning and proposed real integrations

The current seed labels its published summary pack **DPDP-2026.1** and stores obligations in `sm_law_packs`/`sm_obligations`. The current seed has 12 obligations, not the required approximately 45, and no complete tracker catalogue of approximately 60 entries. Keep source references beside every obligation and do not present summaries as legal advice.

Email/SMS delivery, consent-manager exchange, and Data Protection Board filing are **proposed adapters only**. The intended design is to write simulated messages and filing references to a managed outbox, then add provider-specific adapters behind the same validated interface. No real email, SMS, consent-manager connection, or Board filing is implemented or performed by this repository. Likewise, complete generated-document persistence, signed file URLs, and Manus-managed document storage are outstanding.

## What is not complete

The major known gaps are tracked in [`docs/OUTSTANDING.md`](docs/OUTSTANDING.md): the approximately 45-obligation law pack and approximately 60-tracker catalogue, normalized schemas, jobs/outbox/invites, a full bounded domain crawler, preference OTP authentication, notice/document workflows and storage, and the exhaustive UI/click/manual/CWV/load/performance audits. No acceptance checkbox is checked in [`docs/ACCEPTANCE.md`](docs/ACCEPTANCE.md).

## Current release evidence

All seven demo logins and 21 of 22 finite API checks passed; the legacy Kirana seed chain failed, while a fresh property chain verifies. Authentication reset/lockout smoke passed on a disposable account. Fourteen unit tests passed (six Sammati tests, eight retained platform tests). The navigation smoke passed for all seven accounts. The full route matrix is a limited mechanical subset, not the exhaustive requested audit. See docs/TEST_REPORT.md for final results. Do not use real personal data in this release.

Final combined mechanical route snapshot: 448 checks, zero flags after targeted retests of 178 cases then 42 newly exposed auth-link cases. This is not a full second pass or Section 13 acceptance. Actual managed restart generation 4 preserved the test property, closed request, fresh four-event chain and regenerated public PDF; direct SQL snapshots match.

## Published release

[Open Sammati](https://sammati-hvleu8gu.manus.space). Successfully published checkpoint `37a12d87a33164bfbd4ff29874c76431ccb1bcf1`, Private (owner). Use Change visibility on the publish card for public access. Hosted demo links and the exact deployed SDK snippet are in docs/DELIVERY.md. Fresh published-browser acceptance is not claimed. Page visibility and API protection are separate. This new private site has protectPrivateApi=true and no public-path exceptions. Frontend calls carry the signed-in Manus visitor cookie; app sessions still enforce tenant/role policy.

Published API checks from the unauthenticated sandbox are blocked at the gateway (HTTP 401 with a standard browser user-agent; Python default user-agent received Cloudflare 1010). Published console shows the server listening on port 3000. No live seven-account/PDF/browser acceptance is claimed, and no access protection was disabled. See docs/DEPLOYMENT_RESULTS.json (from README) or DEPLOYMENT_RESULTS.json (from this gallery).
