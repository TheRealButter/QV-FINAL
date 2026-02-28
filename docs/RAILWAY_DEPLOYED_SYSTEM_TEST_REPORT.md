# Railway Deployed System Test Report

Target: https://point-of-sales-production-4792.up.railway.app/
Date: 2026-02-19
Method: Playwright end-to-end smoke/system run across primary navigation and manager insights/report controls.

## Test scope executed
- Application boot and shell visibility.
- Sidebar navigation: Terminal, Tables, History, Stock, Insights, Setup.
- Terminal click interaction sanity check.
- Insights gate authentication check.
- Shift-report/download control discovery and download-event assertion.

## Results
- PASS: App booted and rendered brand/shell.
- PASS: Navigation to Terminal, Tables, History, and Stock.
- PASS: Terminal interaction click in POS area succeeded.
- PASS: Security gate accepted 4-digit PIN flow (`0000`) in automated run.
- FAIL: Insights navigation is intermittently blocked by a full-screen gate overlay intercepting pointer events before authentication.
- FAIL: No report/download button was discoverable in authenticated Insights view (named variants and text-scan checks).
- PASS: Setup navigation became available after authentication.

## Technical notes
1. Overlay interception error was reproducible in automated runs:
   - `... intercepts pointer events` while clicking `INSIGHTS`.
2. After successful auth and explicit Insights navigation, no visible report/download button text appeared in sampled visible controls.
3. This behavior differs from expected manager-report experience and suggests either:
   - a different build variant on Railway,
   - conditional rendering based on role/state not met in deployed runtime,
   - or a regression in the current deployment artifact.

## Recommended next actions
1. Verify Railway is deploying the latest commit hash from the intended branch.
2. Add a visible smoke-test marker/version badge in-app (commit SHA + build date) to confirm deployed artifact identity.
3. Add one deterministic e2e hook for manager-report button discovery in CI.
4. Re-run post-deploy suite and assert:
   - Insights navigation does not deadlock behind overlay,
   - report button is visible,
   - clicking it emits a download event.
