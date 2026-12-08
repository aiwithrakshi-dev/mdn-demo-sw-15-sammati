# Feature execution audit report

**Partial smoke coverage; not Section 14 acceptance.** The [feature matrix](FEATURE_MATRIX.md) retains the full required scope and untested rows.

## Recorded API checks

| Check | Result | Evidence |
|---|---|---|
| Demo login owner@kiranamart.demo | pass | API_SMOKE_RESULTS.json |
| Demo login privacy@kiranamart.demo | pass | API_SMOKE_RESULTS.json |
| Demo login engineer@kiranamart.demo | pass | API_SMOKE_RESULTS.json |
| Demo login legal@kiranamart.demo | pass | API_SMOKE_RESULTS.json |
| Demo login owner@arogya.demo | pass | API_SMOKE_RESULTS.json |
| Demo login owner@pragati.demo | pass | API_SMOKE_RESULTS.json |
| Demo login admin@sammati.demo | pass | API_SMOKE_RESULTS.json |
| Cross-tenant resource returns 404 | pass | API_SMOKE_RESULTS.json |
| Engineer cannot create a notice | pass | API_SMOKE_RESULTS.json |
| Owner cannot access admin console | pass | API_SMOKE_RESULTS.json |
| Platform admin console persists organizations | pass | API_SMOKE_RESULTS.json |
| Published notice cannot be patched or regenerated | pass | API_SMOKE_RESULTS.json |
| Unknown public key returns 404 | pass | API_SMOKE_RESULTS.json |
| Unknown property cannot receive another notice | pass | API_SMOKE_RESULTS.json |
| Foreign consent Origin rejected | pass | API_SMOKE_RESULTS.json |
| Signup creates authenticated persistent workspace | pass | API_SMOKE_RESULTS.json |
| Property creation and API reload persist | pass | API_SMOKE_RESULTS.json |
| Fresh property ledger accepts and verifies four events | pass | API_SMOKE_RESULTS.json |
| Existing Kirana ledger integrity | fail | Error: {"valid":false,"chains":[{"propertyId":"273654d0-a520-4bba-9ba2-ce51866e9db3","valid":false,"events":1200,"headHash":"GENESIS","brokenAt":"80318ab9-5598-4e73-9233-9ce4c0c062f7"}],"checkedAt":"2026-12-03T16:02:10.246Z"} |
| Public rights OTP produces verified clocks and tasks | pass | API_SMOKE_RESULTS.json |
| Request closure requires tasks and encrypted response | pass | API_SMOKE_RESULTS.json |
| Hosted English notice PDF is a real PDF | pass | API_SMOKE_RESULTS.json |

## Executed UI evidence

[Capture manifest](CAPTURE_MANIFEST.json) records ten screenshots and two real-backend flow recordings. The scan-to-notice recording displays actual scan/generate/review/independent approval/publication transitions, with API orchestration rather than all-click interaction; generated translations are not legally certified. Banner recording exercises reject, partial update, withdrawal and accept, proves tagged analytics initially blocked then activated, and shows ledger receipt. Already-run JavaScript cannot be undone on withdrawal.

## Restart and direct storage checks

[Before/after snapshots](PERSISTENCE_RESULTS.json) match: true. The managed MySQL database is shared across development and production; all created test identities are fictional, and no production rows were deleted or altered to manufacture integrity results.

## Open execution gaps

The legacy Kirana seed chain is invalid; fresh property chains verify. Complete endpoint-by-role/isolation/CORS/replay tests, direct tamper test, every enabled control, every state/form/select, desktop/phone twelve-flow runs, scheduled-job effects, document storage, real retention, invitations, OTP preference ownership, full scanner and completeness tests remain open. The navigation smoke script is not a click-every-control crawler. See [exact next steps](OUTSTANDING.md).
