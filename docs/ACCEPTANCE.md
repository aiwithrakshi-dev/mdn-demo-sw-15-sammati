# Sammati acceptance checklist

**Review date:** 3 December 2026  
**Decision:** not accepted. Every clause remains unchecked because none currently has all of its subconditions proven on the deployed app. A build, helper-level test, seed row, or visible UI control is not sufficient evidence. Final commands and counts must be recorded in [`docs/TEST_REPORT.md`](TEST_REPORT.md); no passing counts are asserted here.

## Section 18 checklist

- [ ] **All seven demo accounts sign in; wrong passwords fail clearly; a sixth wrong attempt locks the account for 15 minutes.** Account coverage, lockout behavior, and final browser/runtime evidence are not all proven.
- [ ] **A new company completes onboarding, scans a demo site and sees a readiness score with sources.** The complete onboarding-to-score flow is not proven.
- [ ] **Scans of the three demo sites find the planted forms, fields, trackers firing before consent, pre-ticked boxes and missing notice links.** The current scanner is a partial one-page demo scanner, not the accepted full finding audit.
- [ ] **A notice cannot be approved while a required element is missing; it publishes in English and two Indian languages with a PDF.** Completeness gates, translation review, approval separation, immutable versions, and durable PDF evidence are not all proven.
- [ ] **The banner on a demo site records accept, reject, partial and withdraw events; tagged scripts run only after consent; withdrawal is as easy as giving consent.** The current SDK has partial code paths, but the complete demo-site and browser evidence is not proven.
- [ ] **The ledger chain verifies, and a record altered directly in the database is detected at the right place.** Hash verification exists, but database append-only enforcement and the direct-edit test are not proven.
- [ ] **A rights request runs from the public form through OTP, tasks and response to closure, with clocks against the internal target and the 90-day ceiling.** The current workflow stops short of a typed, tested task/response/closure lifecycle.
- [ ] **The active breach shows both clocks, generates the individual notice and the Board report, and closes with a review.** The seeded incident and UI intent do not prove the complete workflow or scheduled clocks.
- [ ] **Retention previews respect the one-year minimum and send 48-hour notices for Third Schedule classes; isolation, CORS and SSRF tests pass.** Retention jobs, notices, and the complete security test set are not proven.
- [ ] **`docs/UI_AUDIT_REPORT.md`: the automated layout checks pass at all seven viewports in both themes and for the banner on every demo site, every screen scores at least 9 on every line, and no Critical, High or Medium finding is open.** The exhaustive audit, scoring, report, and clean rerun do not exist as accepted evidence.
- [ ] **`docs/FEATURE_AUDIT_REPORT.md`: every feature matrix row passes, the crawler finds no dead controls or errors, and data survives a server restart.** The complete click crawler, feature report, persistence checks, and restart proof are not available.
- [ ] **`lint:design`, the style guide and visual regression pass; motion respects reduced motion; 3D appears only in the three allowed places with the poster fallback working; performance and Lighthouse targets are met; all tests pass; axe shows zero serious or critical violations.** The combined design, visual, motion, 3D, performance, test, and axe conditions are not all proven.
- [ ] **The repository contains no Supabase, payment or third-party database code or dependency.** This clause is not checked here because the final repository-wide inspection and parent test report are still the required evidence source.

## Sign-off rule

Do not check a box based on intention, a placeholder screen, a generic resource row, a static screenshot, or a unit/helper test alone. Check a clause only after every subcondition is demonstrated and recorded against the deployed app, database, and required audit artifacts. This file intentionally makes no production-readiness or legal-compliance claim.
