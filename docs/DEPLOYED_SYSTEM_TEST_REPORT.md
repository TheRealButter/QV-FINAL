# Deployed System Test Report

Target: https://point-of-sales-six.vercel.app/
Date: 2026-02-19
Method: Playwright smoke/system pass over all visible navigation sections.

## Coverage completed
- App bootstrap and shell rendering.
- Sidebar navigation for: Terminal, Tables, History, Stock, Insights, Setup.
- POS interaction smoke (clickable terminal menu control).
- Insights manager-gate access flow.
- Report-download control verification on deployed build.

## Results summary
- PASS: App loads and renders brand/shell.
- PASS: Sidebar navigation to Terminal/Tables/History/Stock.
- PASS: Security gate on Insights accepts 4-digit manager PIN flow (tested with 0000 in deployed environment).
- FAIL: Deployed Insights does **not** expose the latest "Download Shift Report" wording and void-reason enhancements expected from the latest repository changes.
- FAIL: Existing deployed "Download Report" button did not emit a browser download event during automated test execution.
- WARNING: Overlay security gate blocks further navigation until PIN is entered; test scripts must authenticate first.

## Key observation
The deployed Vercel instance appears to be running an earlier manager screen variant ("Download Report") instead of the latest repository implementation ("Download Shift Report" + expanded void intelligence sections).

## Immediate next actions
1. Redeploy from the latest commit on the active branch.
2. Re-run the same smoke test after deploy and assert:
   - button label and handler (`Download Shift Report`) are present,
   - browser download event fires,
   - CSV contains void totals and void reason summary rows.
3. Add a post-deploy QA checklist gate to prevent regressions.
