# Sammati validation review

**Review date:** 3 December 2026  
**Scope:** Read-only implementation trace of the existing server/frontend code after one pass through `docs/REQUIREMENTS.md`, `docs/PLAN.md`, and `TODO.md`. No browser run or external tools were used. No application files were edited.

## Executive result

This repository is **not production-ready** and should not be reported as feature-complete. The current implementation has a functioning TypeScript build and a small set of passing unit tests, but the product is still a partial scaffold: most domain data is stored in one generic JSON table, route-level authorization is broader/different from the required workflow, public privacy boundaries are incomplete, and several frontend controls call contracts the backend does not implement.

Evidence run during this review:

- `pnpm check` — passed.
- `pnpm test -- --run` — passed 3 files / 11 tests, but these are limited to platform helpers, logout, consent hash helpers, and deadline helpers. There are no route-level MySQL integration tests for the required invariants, tenant isolation, public endpoints, or role matrix.
- Browser/UI validation was not performed, as requested.

## Top 10 production blockers

### 1. The persistence model is not the required domain model

**Status: confirmed blocker; implementation is partial.**

`server/sammati/schema.ts:95-110` defines almost all tenant domain records as `sm_resources(kind, status, data JSON)`. The only separate domain table is `sm_consent_events`; there are no normalized tables for properties, scans/findings, data categories, purposes, systems, processors, flows, notices/versions, requests/tasks, incidents/events, retention rules/runs, documents/evidence, outbox, notifications, job runs, API keys, or parental consents. `drizzle/0001_sammati_backend.sql:73-147` confirms that the deployed migration has the same shape. The migration also has no foreign keys, including for `org_id`, `property_id`, `user_id`, `pack_id`, or membership references.

This prevents database-enforced tenancy and the required relational invariants; it also makes the apparent domain functionality dependent on unvalidated JSON keys. The seed explicitly writes properties, scans, notices, processors, requests, incidents, and other records into this generic table (`server/sammati/seed.ts:32-34`).

**Next fix:** replace the generic resource façade with typed Drizzle tables and shared Zod/domain schemas, preserving `org_id` on every tenant table and explicit foreign keys/indexes. Add migrations rather than editing the existing migration in place. Refactor `server/sammati/index.ts` resource handlers into domain services/repositories (one service per module), and add relational integration tests for cross-org and cross-property queries before migrating seed data.

### 2. Server authorization does not implement the required role/workflow matrix

**Status: confirmed blocker.**

`permission()` in `server/sammati/index.ts:120-130` returns `false` for `platform_admin`, so the seeded platform admin cannot use the resource API at all. There are no implemented admin API routes for law-pack editing, organizations, users, system health, job runs, or simulated outbox; `/admin/*` in `client/src/App.tsx:23` merely mounts the ordinary app shell and generic pages.

The same generic mutation path permits broad `PATCH` updates (`index.ts:289`) and action status changes (`index.ts:290`) without transition rules, required evidence, approver separation, or author tracking. The requirements require publish/approve separation and an approver other than the author; the data model has no author field and the route does not check one. Frontend role decisions also diverge: `client/src/pages/Resources.tsx:37-38` allows controls such as notice review, while the backend action implementation has no `review` branch.

**Next fix:** centralize authorization as typed policies keyed by role, resource, and action; add server tests for every row of the requirements matrix, including platform-admin-only operations. Add `created_by`, `approved_by`, `published_by`, and transition/audit records to notices/documents. Implement separate admin routers and do not rely on client `canWrite()`/`canUseAction()` for security.

### 3. Consent ledger immutability and concurrent append are not enforced by the database

**Status: confirmed blocker.**

The schema only has a unique hash and an index (`server/sammati/schema.ts:112-130`); there is no trigger or check preventing `UPDATE`/`DELETE`, and the SQL migration has no such trigger (`drizzle/0001_sammati_backend.sql:89-107`). Application code merely omits a consent resource endpoint. A direct database edit can still change or remove an event. `GET /consents/verify` (`server/sammati/index.ts:292`) can detect many middle-of-chain edits, but a deleted tail can leave a valid shortened chain, and verification itself is not a replacement for append-only enforcement.

The normal public consent append uses an in-process property lock (`index.ts:302`), but the preference-centre append at `index.ts:307` does not use that lock or a transaction. Concurrent preference updates can therefore choose the same `prevHash`, causing a collision or a broken chain. Public consent also accepts arbitrary `noticeVersion`, purpose values, language, and channel without checking the property’s published banner/notice configuration.

**Next fix:** add a database-supported append-only mechanism (trigger where supported, otherwise a restricted writer procedure/DB role plus an immutable event table), transactionally serialize per-property appends, and enforce a unique `(property_id, sequence)` or equivalent monotonic position. Route all append paths through one `appendConsentEvent()` domain function. Validate allowed purposes and published notice version against the property. Add tests that attempt direct update/delete, concurrent append, changed tail, and cross-property replay.

### 4. Public endpoints do not consistently bind requests to the intended property/principal or protect lookup privacy

**Status: confirmed blocker.**

The public route is supposed to be `/n/:orgSlug/:propertySlug`, and the frontend sends `propertySlug` (`client/src/pages/PublicPages.tsx:361-362`), but `GET /public/notice/:orgSlug` (`server/sammati/index.ts:301`) ignores the query and selects the first published notice for the organisation. A request for one property can therefore receive another property’s notice. `findPropertyByKey()` scans every property (`index.ts:135-139`) and the schema does not make public keys unique.

`POST /public/rights/verify` searches every request in the database by reference without an organisation predicate (`index.ts:304`), while the verification schema does not include `orgSlug`. Preferences are an unauthenticated identifier oracle: `GET /public/preferences` and `POST /public/preferences/lookup` (`index.ts:305-306`) return the latest purposes/event for an organisation-wide principal hash without OTP or equivalent verification. The public routes have no visible rate limiter or property-domain CORS enforcement; the consent SDK explicitly uses `credentials:'omit'` (`server/sammati/sdk.ts:43`) but the server does not validate origin/property binding.

**Next fix:** make every public lookup carry and enforce a property/public-key scope; resolve notices by `(org_id, property_id, version, published)`; add unique public-key constraints. Bind rights verification to the request’s org and rate-limit OTP attempts. Require a verified one-time challenge before returning preference state. Add explicit origin/CORS, request-size, replay, and rate-limit middleware for public consent/demo/rights routes, with cross-org and cross-property tests.

### 5. Rights requests are not clocked from verification and the workflow is not implemented end to end

**Status: confirmed blocker; visible UI is partial.**

`POST /public/rights` calculates `dueInternal` and `dueStatutory` using `new Date()` before verification (`server/sammati/index.ts:303`). `POST /public/rights/verify` later sets `verifiedAt` but does not recalculate either date (`index.ts:304`), violating the stated “days since a rights request or grievance was verified” rule. OTPs have no attempt counter, expiry, or rate limit, and the verify route has no organisation scope.

The implementation stores the request as a generic resource and stops at `open`; there are no typed `request_tasks`, response/closure workflow, access report, processor/system task creation, rejection reason, escalation, or status tracking endpoint. The public UI itself ends after verification (`client/src/pages/PublicPages.tsx:550-557`) and does not offer tracking by reference.

**Next fix:** create typed request/request-task tables and a request domain service. Set `verified_at` atomically and calculate both due dates from it. Implement OTP expiry, attempt limits, rate limiting, status/reference lookup scoped to the organisation, assignment, task completion, response/closure, rejection reason, and audit timeline. Add tests for internal-target changes, the 90-day ceiling, overdue escalation, and unverified requests.

### 6. The scanner is a one-page DOM snapshot, not the required restricted scanner

**Status: confirmed blocker; implementation is partial.**

`server/sammati/scanner.ts:3-36` only accepts three path strings and loads one page once. It records form fields and `script[src]` elements, plus a simple missing-link check. It does not crawl up to 50 pages, respect `robots.txt`, enforce one request/second or a three-minute run limit, perform before/after consent comparisons, inspect cookies or attempted network requests, match a tracker catalogue, detect pre-consent firing/pre-ticked controls robustly, classify the required multilingual categories, or persist scan/findings rows.

The action route stores the result as extra JSON on the property resource (`server/sammati/index.ts:290`) rather than creating a scan and finding history. `assertDemoSiteUrl()` is useful for the demo-only restriction, but it is not a verified-domain/SSRF implementation for the production requirement.

**Next fix:** implement `server/sammati/scanner/` as a bounded job with URL verification/SSRF checks, robots handling, page/request/cookie capture, consent-state replay, tracker catalogue matching, multilingual field rules, and persisted scan/finding records. Keep the demo-only mode explicit, and add fixture-site tests for all planted issues and forbidden URLs.

### 7. Seed/reset coverage is not idempotent or complete enough for the acceptance checklist

**Status: confirmed blocker.**

There is no `npm run seed`/`pnpm seed` script in `package.json:6-17`; seeding happens implicitly at server registration (`server/sammati/index.ts:206-207`). The “reset demo data” route deletes consent/resources and returns success (`index.ts:276-284`) but never calls the implemented `reseedDemoWorkspace()` in `server/sammati/seed.ts:37-42`, leaving the workspace empty after the UI says it was reset.

`ensureInitialSeed()` only checks whether any organisation exists and then upgrades Kirana (`seed.ts:26-27`); a partial database cannot be repaired into the required seven accounts/four organisations. The seed contains 12 obligations, not the approximately 45 required, and no tracker catalogue, job-run/outbox data, typed requests/tasks/incidents, parental-consent table, or realistic per-company records in the required shape (`seed.ts:14-15`, `32-34`).

**Next fix:** expose a deterministic, explicitly named seed command and a transactional, versioned seed migration. Make reset call `reseedDemoWorkspace()` and verify the post-reset fixture. Seed all required law-pack/tracker/demo records and accounts, with dates relative to a supplied clock. Add repeat-run, partial-database, reset-isolation, and restart persistence tests.

### 8. Multiple frontend/API contracts are demonstrably mismatched, creating false-success controls

**Status: confirmed blocker.**

- Preferences: the UI sends `event: "withdrawn"` (`client/src/pages/PublicPages.tsx:610-617`), but `preferenceSchema` has no `event` field (`server/sammati/index.ts:44`), and the endpoint always writes `event: "updated"` (`index.ts:307`). The UI marks the choice withdrawn locally even though the ledger says updated.
- Demo forms: the UI posts raw fields plus `publicKey` (`PublicPages.tsx:731-739`), while `demoSubmitSchema` expects a nested `payload` (`index.ts:46`). Zod strips the raw fields, so the server accepts a success response while storing an empty payload/zero fields.
- Notices: the UI calls `review` (`Resources.tsx:170`), but the server action switch at `index.ts:290` has no `review` branch and returns `ACTION_NOT_SUPPORTED`. The submitted language/content is ignored by the generic approve path.
- The frontend role/action helpers are therefore not reliable evidence of server capability; controls must be tested against the real route contract.

**Next fix:** define shared request/response schemas in `shared/`, consume them from both client and server, and make unknown fields fail rather than silently strip for security-sensitive public actions. Add contract tests for each mutation and remove/disable controls until the backend action exists. Implement a real preference withdrawal event, nested demo payload handling (or change the client), and notice review/save semantics.

### 9. Notice/document generation and publication are placeholders rather than a versioned immutable workflow

**Status: confirmed blocker; implementation is partial.**

The seeded notices are short hand-written strings (`server/sammati/seed.ts:33`) and the route exposes only the first published generic resource with fallback English/Indic content (`server/sammati/index.ts:301`). There is no completeness gate for the required notice elements, no translation review/approval state per language, no generated diff/version workflow, no PDF rendering/storage path, and no hosted property-specific immutable version endpoint. The generic action route can set `published` without checking completeness or approval (`index.ts:290`), and generic PATCH can mutate a published resource (`index.ts:289`) despite the frontend displaying a read-only note (`client/src/pages/Resources.tsx:170`).

Document generation is similarly only a generic `generate` status/data marker; no renderer, law-pack provenance per generated sentence, wording guard, signed file URL, or approval evidence is implemented in this trace.

**Next fix:** create notice/version/document domain services and tables. Generate from confirmed data-map inputs, run a required-element validator, track language review state, store immutable snapshots and diffs, require a distinct non-author approver, render PDFs through the approved server renderer, and serve only the requested published property/version. Add immutable update/publish/PDF and translation tests.

### 10. Required operational security and scheduled workflow infrastructure is absent or incomplete

**Status: confirmed blocker.**

The requirements call for sliding 14-day sessions, strict public/app policies, rate limits, CORS-limited public endpoints, signed file URLs, no personal data in URLs/logs, and minute/hourly/nightly idempotent jobs. `loadAuth()` checks expiry but never renews a session (`server/sammati/index.ts:99-114`); there is no failed-login concurrency test or route integration test. The package has `node-cron` as a dependency, but this implementation trace has no `node-cron` registration, job-run table, lock, breach clock, request escalation, scheduled scan, ledger verification, retention preview, or processor reminder implementation. The schema/migration also omit the required outbox, notifications, job-runs, integrations, API keys, evidence, and retention/incident event tables.

The public endpoints in `index.ts:296-307` have no visible rate-limit/CORS middleware, and `clientIp()` (`index.ts:57`) is a simple string transformation rather than a trusted proxy/rate-limit identity policy. Passing TypeScript/unit checks does not establish these runtime controls.

**Next fix:** add centralized security middleware with explicit trusted-proxy/origin policy, separate app/SDK CSP, HSTS/secure cookie production enforcement, rate limits and replay protection. Implement sliding session renewal and route-level auth tests. Add typed job/outbox tables plus idempotent cron handlers with database locks and `job_runs`, then test breach/request/retention/ledger jobs with a controlled clock.

## Confirmed partials versus unverified claims

The following pieces exist but must not be described as complete:

- Password hashing, basic session creation, logout, reset-token hashing, masking, AES-GCM helper functions, consent hash canonicalization, and deadline helper functions exist. Only the helper-level tests were executed.
- The client has routes, loading/error/empty-state components, a resource table, and a public banner shell. These do not prove that the corresponding end-to-end workflows work.
- `verifyConsentHash()` can identify many altered fields in an event when the expected chronological chain is available. It is not database immutability and is not sufficient evidence for append-only production storage.
- The scanner’s demo-path allowlist is safer than accepting arbitrary URLs, but the full scanner requirements and verified-domain path are not implemented.
- No browser audit, deployed-app acceptance checklist, axe run, visual regression, Lighthouse/performance check, MySQL integration run, or cross-tenant adversarial test was performed in this read-only pass.

## Recommended implementation order

1. Replace/introduce normalized schema, foreign keys, shared Zod contracts, and a transaction boundary for tenant-scoped repositories.
2. Implement server policy/role tests and public endpoint isolation/rate-limit tests before adding more UI controls.
3. Make consent append-only and transactional; implement typed rights requests and notice/version workflows.
4. Fix seed/reset and add a real seed command plus deterministic integration fixtures.
5. Replace the scanner stub with persisted bounded scan jobs.
6. Reconcile frontend controls with generated shared API contracts; then run the browser acceptance and feature audits required by `TODO.md`.

Until those changes and the required route/database/browser tests pass, the honest status is **working shell with partial backend workflows, not a production-ready DPDP compliance kit**.

## Superseding repairs and evidence

Keep this read-only review as a historical implementation trace. Subsequent repairs added real public notice PDFs, exact property selection, immutable published notice API guards, independent approval/review checks, verified request clocks/tasks, encrypted response/closure, one-page persisted scanner findings, shared per-process preference append locking, and canonical hosted-demo keys. Actual final finite tests are recorded in TEST_REPORT.md. These repairs do not prove full normalized schemas, distributed security, complete role/feature matrix, retention/jobs/invites, preference OTP ownership or exhaustive audits. The invalid legacy Kirana ledger remains a blocker.
