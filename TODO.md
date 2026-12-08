# Outcomes

## 18. Final acceptance checklist

Verify on the deployed app, tick in `docs/ACCEPTANCE.md`, and fix any failure before reporting completion.

- [ ] All seven demo accounts sign in; wrong passwords fail clearly; a sixth wrong attempt locks the account for 15 minutes.
- [ ] A new company completes onboarding, scans a demo site and sees a readiness score with sources.
- [ ] Scans of the three demo sites find the planted forms, fields, trackers firing before consent, pre-ticked boxes and missing notice links.
- [ ] A notice cannot be approved while a required element is missing; it publishes in English and two Indian languages with a PDF.
- [ ] The banner on a demo site records accept, reject, partial and withdraw events; tagged scripts run only after consent; withdrawal is as easy as giving.
- [ ] The ledger chain verifies, and a record altered directly in the database is detected at the right place.
- [ ] A rights request runs from the public form through OTP, tasks and response to closure, with clocks against the internal target and the 90-day ceiling.
- [ ] The active breach shows both clocks, generates the individual notice and the Board report, and closes with a review.
- [ ] Retention previews respect the one-year minimum and send 48-hour notices for Third Schedule classes; isolation, CORS and SSRF tests pass.
- [ ] `docs/UI_AUDIT_REPORT.md`: the automated layout checks pass at all seven viewports in both themes and for the banner on every demo site, every screen scores at least 9 on every line, and no Critical, High or Medium finding is open.
- [ ] `docs/FEATURE_AUDIT_REPORT.md`: every feature matrix row passes, the crawler finds no dead controls or errors, and data survives a server restart.
- [ ] `lint:design`, the style guide and visual regression pass; motion respects reduced motion; 3D appears only in the three allowed places with the poster fallback working; performance and Lighthouse targets are met; all tests pass; axe shows zero serious or critical violations.
- [ ] The repository contains no Supabase, payment or third-party database code or dependency.

---

