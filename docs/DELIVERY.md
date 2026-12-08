# Sammati release gallery and handoff

This is a substantial tested partial implementation, not the production-ready completion requested. See [outstanding work](OUTSTANDING.md), [test report](TEST_REPORT.md), [UI audit](UI_AUDIT_REPORT.md), [feature audit](FEATURE_AUDIT_REPORT.md), [feature matrix](FEATURE_MATRIX.md), [acceptance checklist](ACCEPTANCE.md), and [setup/architecture/account guide](../README.md).

## Ten screenshots

1. [Landing hero](screenshots/delivery/01-landing.png)
2. [Readiness dashboard](screenshots/delivery/02-dashboard.png)
3. [Saved scanner findings](screenshots/delivery/03-scan-results.png)
4. [Persisted data-flow map](screenshots/delivery/04-data-map.png)
5. [Kannada published notice](screenshots/delivery/05-kannada-notice.png)
6. [Consent banner on a phone](screenshots/delivery/06-phone-banner.png)
7. [Verified fresh audit ledger](screenshots/delivery/07-ledger-chain.png)
8. [Request clock](screenshots/delivery/08-request-clock.png)
9. [Breach clocks](screenshots/delivery/09-breach-clocks.png)
10. [Living design-system page](screenshots/delivery/10-design-system.png)

The verified-ledger screenshot is a separate fictional audit workspace with four newly appended events. The old seeded Kirana ledger fails verification and was not rewritten or deleted; [its invalid proof is preserved](screenshots/kirana-invalid-chain.png). The gallery does not conceal that blocker. Captures are from the development runtime, not a fresh published-browser acceptance run. They are native full-page, not a completed stitched visual-regression baseline.

## Two recordings

[Scan to independently approved and published notice](recordings/scan-to-published-notice.webm) uses real saved scan and notice transitions, displayed in the app. Setup and review transitions are orchestrated through the real API, not a complete click-every-control test. Generated translations are marked for review; no legal certification is claimed.

[Banner choices reaching the ledger](recordings/banner-to-ledger.webm) exercises reject, partial consent, withdrawal and accept. The tagged analytics fixture is blocked before consent and starts after optional consent. Withdrawal cannot undo already-executed JavaScript; it blocks future gated loads. The recording preceded the canonical-demo-key repair, so its storefront title may be the audit property used in the scoping test. The current phone screenshot shows the corrected Kirana mapping.

## Demo access

All seven accounts use `Demo@12345`: `owner@kiranamart.demo`, `privacy@kiranamart.demo`, `engineer@kiranamart.demo`, `legal@kiranamart.demo`, `owner@arogya.demo`, `owner@pragati.demo`, `admin@sammati.demo`.

Demo paths: `/demo-sites/kirana-mart`, `/demo-sites/arogya-labs`, `/demo-sites/pragati-kids`. Use fictional data only. No real email, SMS, consent-manager connection or Board filing is performed. All workspaces use “Demo plan, no billing.”

```html
<script src="/sdk/v1/sammati.js" data-sammati-key="kirana-public" defer></script>
```

This root-relative snippet is for the same deployed origin. For an external verified site, use the deployed HTTPS origin as the script URL; external-domain verification and production preflight/CORS support remain incomplete.

Published successfully: [https://sammati-hvleu8gu.manus.space](https://sammati-hvleu8gu.manus.space). Visibility is Private (owner): pages require Manus login/site access. Use Change visibility on the publish card to make it public if desired. Publication is not production acceptance.

Both WebM files were validated with ffprobe: banner recording 14.16 seconds; scan-to-notice recording 55.08 seconds.

## Published demo URLs

- [Kirana Mart](https://sammati-hvleu8gu.manus.space/demo-sites/kirana-mart)
- [Arogya Labs](https://sammati-hvleu8gu.manus.space/demo-sites/arogya-labs)
- [Pragati Kids](https://sammati-hvleu8gu.manus.space/demo-sites/pragati-kids)

```html
<script src="https://sammati-hvleu8gu.manus.space/sdk/v1/sammati.js" data-sammati-key="kirana-public" defer></script>
```

This is the same-origin demo installation. Private page/asset access, external-domain verification, production CORS/preflights and preference OTP ownership remain blockers for external production embedding. The page-visibility gate is separate from API protection. This new private site has protectPrivateApi=true with no public-path exceptions; external API checks are blocked until an authorized visitor signs in. Application sessions and tenant checks remain necessary. Use fictional data only.

Published API checks from the unauthenticated sandbox are blocked at the gateway (HTTP 401 with a standard browser user-agent; Python default user-agent received Cloudflare 1010). Published console shows the server listening on port 3000. No live seven-account/PDF/browser acceptance is claimed, and no access protection was disabled. See docs/DEPLOYMENT_RESULTS.json (from README) or DEPLOYMENT_RESULTS.json (from this gallery).

Platform site analytics are disabled and the Manus badge/scripts hidden; configuration read-back confirmed analytics.enabled=false and branding.hideManusBadge=true. This is a stored platform-setting change, not a fresh published-page tracking audit. Other platform/CDN analytics may remain. Full live consent/hostile-CSS acceptance is open.
