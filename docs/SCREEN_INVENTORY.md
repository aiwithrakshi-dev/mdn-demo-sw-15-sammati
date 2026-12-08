# Screen inventory

**Review date:** 3 December 2026  
**Status:** route inventory from `client/src/App.tsx` and current page components; the state matrix below is **not fully tested**. Presence of a route or component is not acceptance evidence.

## State convention

Unless otherwise noted, each screen should have these states: **loading** (route/query skeleton), **empty** (one clear next action), **error** (message and retry), **populated**, **long content**, and **permission-limited**. The intended requirement also includes 360 px behavior, phone table-to-card behavior, keyboard access, and light/dark themes. These states and viewports were not exhaustively exercised in this inventory pass; the final evidence belongs in `docs/TEST_REPORT.md`, `docs/UI_AUDIT_REPORT.md`, and the eventual feature audit report.

Roles: `public` means no account; app roles are `Owner`, `Privacy lead`, `Engineer`, `Legal reviewer`, `Auditor`; `Platform admin` is the admin scope. The current client may render broader generic resource controls than the server truly supports.

## Routes

| ID | Route / screen | Roles | States / important controls |
|---|---|---|---|
| S-01 | `/` landing | Public | Hero/countdown, law/source story, banner/demo CTAs, FAQ and legal-advice copy; loading/error/long-content and performance not fully tested. |
| S-02 | `/login` | Public | Demo-account chips, login validation, wrong-password/locked response, loading/error; not fully tested. |
| S-03 | `/signup` | Public | Organization and password form, validation, submit loading/error; not fully tested. |
| S-04 | `/forgot-password` | Public | Email form, success/demo-link and error states; not fully tested. |
| S-05 | `/reset-password/:token` | Public with token | New-password form, invalid/expired token error, success; not fully tested. |
| S-06 | `/invite/:token` | Invitee | Invite acceptance/auth state is routed through `Auth`; complete invite backend is outstanding and untested. |
| S-07 | `/n/:orgSlug/:propertySlug` | Public | Published notice, language selector, PDF link, source/guidance copy; loading/error/populated/long Indic notice not exhaustively tested. |
| S-08 | `/rights/:orgSlug` | Public | Rights/grievance form, OTP step, demo code, verified success/reference; status tracking through closure is not implemented/proven. |
| S-09 | `/preferences/:orgSlug` | Public | Identifier lookup, recorded choices, withdraw-all action, empty/error/loading; OTP/authentication and privacy boundary are not implemented/proven. |
| S-10 | `/demo-sites/kirana-mart` | Public | Hosted demo form, planted issues, consent banner, submit success/error; scanner/banner/hostile-host tests not complete. |
| S-11 | `/demo-sites/arogya-labs` | Public | Health/prescription fixture form and banner; same state/audit caveat as S-10. |
| S-12 | `/demo-sites/pragati-kids` | Public | Child/guardian fixture form and banner; same state/audit caveat as S-10. |
| S-13 | `/law-pack` | Public | Published pack list, source references, empty/error/loading; current seeded count and law-pack completeness are partial. |
| S-14 | `/privacy` | Public | Legal page; long-content/responsive/accessibility audit not complete. |
| S-15 | `/terms` | Public | Legal page; long-content/responsive/accessibility audit not complete. |
| S-16 | `*` 404 | Public | Missing-route recovery links; not fully tested. |
| S-17 | `/app` dashboard | Authenticated app roles | Readiness score, countdown, next actions, consent trend, properties and clocks; loading/empty/error/permission and data correctness not fully tested. |
| S-18 | `/app/onboarding` | Owner, Privacy lead (intended) | Company/profile/questionnaire/site setup; scan-to-score flow is partial and not proven end to end. |
| S-19 | `/app/properties` and `/:id` | Owner, Privacy lead, Engineer, Legal/Auditor view | List/detail; tabs: **Scans, Banner, Install, Forms**. Create/scan/install controls and permissions are not fully tested. |
| S-20 | `/app/scans` and `/:id` | Owner, Privacy lead, Engineer, Legal/Auditor view | Scan list/detail, findings/confirm/ignore intent; current scanner is demo-only and one-page, not a full crawler. |
| S-21 | `/app/data-map` and `/:id` | Owner, Privacy lead, Legal reviewer, Auditor view | Flow list/diagram/detail/edit; generic resource storage and workflow evidence are partial. |
| S-22 | `/app/notices` and `/:id` | Owner, Privacy lead, Legal reviewer, Auditor view | Notice editor, language selector, source, generate/review/approve/publish controls; review contract mismatch and completeness/version workflow remain. |
| S-23 | `/app/consents` and `/:id` | All authenticated roles with ledger access | Search/filter/table, per-record detail, **Verify chain**, JSON export; append-only and full history/export acceptance are not proven. |
| S-24 | `/app/requests` and `/:id` | Owner, Privacy lead; Engineer tasks; Legal/Auditor view | Inbox/detail, request clock, timeline/tasks/response/close intent; typed tasks and closure workflow are not complete. |
| S-25 | `/app/processors` and `/:id` | Owner, Privacy lead, Legal reviewer; Engineer/Auditor view as permitted | Vendor detail, generate/sign agreement; document/storage/signature evidence is partial. |
| S-26 | `/app/incidents` and `/:id` | Owner, Privacy lead, Legal reviewer; Engineer tasks; Auditor view | Incident detail, breach-clock/notify/report/close intent; active breach end-to-end flow is not proven. |
| S-27 | `/app/retention` and `/:id` | Owner, Privacy lead; Engineer tasks; Auditor view | Rules, preview, run check; erasure jobs, notices, minimum retention and persistence are not complete. |
| S-28 | `/app/children` and `/:id` | Owner, Privacy lead, Legal reviewer; Auditor view | Child/guardian records and safeguards; parental-consent table/workflow is not normalized or proven. |
| S-29 | `/app/safeguards` and `/:id` | Owner, Privacy lead, Legal reviewer; Auditor view | Safeguard records/status/evidence; generic resource workflow only. |
| S-30 | `/app/obligations` and `/:id` | Owner, Privacy lead, Legal reviewer; Engineer/Auditor view | Law-pack obligation rows, source refs, status/evidence intent; current pack is partial and admin editing is read-only. |
| S-31 | `/app/documents` and `/:id` | Owner, Privacy lead, Legal reviewer; Auditor view | Generate/preview/download text intent; PDF/file storage, wording guard, approvals and signed URLs are outstanding. |
| S-32 | `/app/activity` and `/:id` | Authenticated app roles by organization | Audit/activity list/detail; audit coverage and long-list behavior not fully tested. |
| S-33 | `/app/team` and `/:id` | Owner and permitted viewers | Team list/detail; current generic page is read-only and invite workflow is outstanding. |
| S-34 | `/app/settings/*` | Owner; other roles view where permitted | Company, grievance contact, languages, target days, data/reset, account settings; reset is demo-only and full tabs/permissions untested. |
| S-35 | `/app/design-system` | Authenticated app roles | Token/component style guide and motion/3D examples; completeness and visual-regression acceptance not proven. |
| S-36 | `/admin` | Platform admin | Read-only admin overview; non-admin rejection and data display untested. |
| S-37 | `/admin/law-pack` | Platform admin | Obligation list/source; edit/version/publish is not implemented. |
| S-38 | `/admin/tracker-catalogue` | Platform admin | Route shell/read-only admin; catalogue management is not implemented. |
| S-39 | `/admin/organizations` | Platform admin | Organization list; CRUD/tenant operations are not implemented. |
| S-40 | `/admin/users` | Platform admin | User list; management actions are not implemented. |
| S-41 | `/admin/system` | Platform admin | Activity/system view; job runs and simulated outbox are not implemented. |

## Shared interaction inventory

| ID | Interaction surface | Where | Intended states / status |
|---|---|---|---|
| I-01 | App shell sidebar and phone bottom navigation | Authenticated app | Active/collapsed/phone states; role hiding and keyboard navigation not exhaustively tested. |
| I-02 | Company switcher, command menu, notifications, user menu | App shell | Open/close/focus/empty/error; full menu and keyboard audit not proven. |
| I-03 | Demo banner/dismissible notice | Demo workspaces | Visible/dismissed state; not exhaustively tested. |
| I-04 | Create-record modal | Generic resource screens | Open/close, valid/invalid/loading/error, cancel; contracts are generic and feature-specific validation is incomplete. |
| I-05 | Property tabs | S-19 | Scans/Banner/Install/Forms active/empty/populated; not exhaustively tested. |
| I-06 | Notice language/editor actions | S-22 | Language switch, generate, review, approve, publish, read-only published state; review endpoint mismatch is known. |
| I-07 | Consent toolbar | S-23 | Search/filter, verify chain, export, loading/error; not tested against large ledger. |
| I-08 | Request/incident/retention action rows | S-24, S-26, S-27 | Disabled/permission/loading/error; backend workflows are partial. |
| I-09 | Toast/status feedback and retry controls | App and public screens | Success/error/status announcements; exhaustive screen-reader/toast audit not run. |
| I-10 | Consent banner and preferences dialog | S-10–S-12 and blank/host pages | Loading/config error, first visit, accept/reject/manage/withdraw, keyboard trap/reduced motion; full banner matrix and hostile-CSS audit not tested. |
| I-11 | Public notice language/PDF links | S-07 | Language fallback, PDF success/error; property isolation and long Indic content not proven. |
| I-12 | Public rights OTP/status controls | S-08 | Form validation, OTP invalid/success, reference; closure/status tracking is incomplete. |
| I-13 | Public preference lookup/withdraw | S-09 | Empty/loading/error/withdraw success; OTP authentication is a major outstanding gap. |
| I-14 | Demo form submit | S-10–S-12 | Invalid/valid/loading/error/success; one contract path is covered by code but not accepted by a browser test. |
| I-15 | Create modal and Radix dialog surfaces | I-04 and auth/settings flows where rendered | Open/close, focus return, keyboard escape, validation, loading/error; current code uses a generic `Modal` plus Radix dialog primitives, and the complete dialog audit is not tested. |
| I-16 | App menu, tooltip, and navigation popover surfaces | I-01–I-03 and resource controls | Open/close, focus, permission explanation, long labels; current code contains menu/tooltip primitives, but the exhaustive menu/tooltip audit is not tested. |
| I-17 | Sheets, drawers, and toast surfaces | Current route/component trace | No dedicated sheet/drawer/toast usage was identified in the inspected route code; available primitives and any runtime-rendered instances remain unverified rather than being treated as complete. |

No row above should be read as a completed audit result. “Not exhaustively tested,” “partial,” and “outstanding” are intentional status values.

## Final mechanical coverage

The audit script covers 32 route pages at seven viewports in two themes, using seeded Owner session and public/auth pages. It does not separately execute every inventory tab/dialog/drawer/toast/state/permission case. Before-repair evidence and targeted retest results are preserved. See UI_AUDIT_REPORT.md for actual combined flags and unresolved coverage; the inventory is not a passing certificate.
