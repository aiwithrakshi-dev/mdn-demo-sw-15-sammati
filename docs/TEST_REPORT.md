# Test report

Reviewed 3 December 2026. This is a tested partial release, not production acceptance.

## Build and unit checks

Final commands: `pnpm check`, `pnpm test`, `pnpm build`, `pnpm lint:design`. Recorded logs are [types](typecheck.log), [tests](tests.log), [build](build.log), [design syntax lint](design-lint.log). Vitest records 14 passing tests in 4 files: 6 Sammati security/scanner tests and 8 retained platform/starter tests. The lint runner checks colour/font-size/arbitrary-value/motion syntax; it is not a complete computed-token or ESLint/Prettier audit.

## API and authentication

Finite API smoke: 21/22 passing. Existing Kirana ledger integrity. See [raw API results](API_SMOKE_RESULTS.json). All seven accounts were exercised. A fictional new workspace is retained; no existing production rows were deleted.

Authentication smoke: 5/5 passing. Reset single-use/replay, old/new passwords, HTTPS cookie flags, and fifth/sixth failed-attempt lockout were tested on a disposable account. The actual 15-minute expiry was not time-advanced or awaited. See [raw auth results](AUTH_SMOKE_RESULTS.json).

## UI and navigation

Route matrix: 448 combined checks; 0 flagged. The original 448 case pass flagged 178 cases. Targeted retest one covered 178 cases; targeted retest two covered 42 cases. The current snapshot merges original unaffected cases with retest results. See UI_AUDIT_BEFORE_REPAIRS.json and the two retest JSON files. This is not a second full inventory run. See [UI report](UI_AUDIT_REPORT.md) and [raw matrix](UI_AUDIT_RESULTS.json). This is the seven-size/two-theme route subset, not every dialog/tab/state or thirteen-category/manual audit.

Navigation/control smoke: 7/7 account runs pass. See [raw navigation results](CLICK_AUDIT_RESULTS.json). The crawler checks sidebar routes, theme and command dialog, not every enabled control, select option, destructive action or full workflow.

## Persistence

Before/after actual managed runtime restart snapshots match: **true**. Property, closed request, fresh ledger head/count and direct managed SQL rows were compared. A public PDF remained renderable from saved content. [Persistence evidence](PERSISTENCE_RESULTS.json). On-demand PDFs are not stored in managed object storage; regeneration is not a claim of durable file-path persistence.

## Performance

SDK source 9,020 bytes and gzip 3,173 bytes, under the 15 KB size budget. Banner-under-100-ms timing is unmeasured. Build chunks include main 97.97 KB gzip, Dashboard 111.24 KB, GSAP Reveal 28.29 KB and lazy SealScene 252.49 KB. The 3D chunk exceeds 200 KB; combined app-route delivery exceeds the 230 KB target. No Lighthouse, CWV, 200 events/s p95, 100k-ledger or low-end-phone benchmark is claimed.

## Unexecuted coverage

No complete Supertest endpoint-by-role matrix, DB-trigger tamper prevention, distributed append stress test, full verified-domain scanner, all twelve desktop/phone flow runs, manual screen reader, 200% zoom/text spacing, hostile-host CSS, scheduler runs, durable storage proof, or expert nine-per-line audit is proven. See [outstanding work](OUTSTANDING.md).

## Publication and live checks

Publication receipt confirms https://sammati-hvleu8gu.manus.space, checkpoint 37a12d87a33164bfbd4ff29874c76431ccb1bcf1, Private (owner). Published console shows startup on port 3000. Direct sandbox API checks are blocked by separate private API gateway protection (HTTP 401 with browser user-agent; default Python client received Cloudflare 1010). These are not passing deployed tests or demonstrated application failures. No page/login-gate bypass or API protection change was made. [Deployment evidence](DEPLOYMENT_RESULTS.json). Sign in as the authorized owner or choose public visibility on the publish card, then run full deployed acceptance.

Platform site analytics are disabled and the Manus badge/scripts hidden; configuration read-back confirmed analytics.enabled=false and branding.hideManusBadge=true. This is a stored platform-setting change, not a fresh published-page tracking audit. Other platform/CDN analytics may remain. Full live consent/hostile-CSS acceptance is open.
