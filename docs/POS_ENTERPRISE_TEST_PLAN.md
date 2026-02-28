# POS Enterprise QA Test Plan (Platform-Executable Scope)

This test plan focuses on what is currently executable in this web app today, while mapping to enterprise POS goals.

## 1. Scope implemented in current platform

### Implemented + testable now
- User login overlay with username/password credentials and lockout policy.
- Shift-gated sales workflow (must open shift before sale actions).
- Shift open/close reconciliation (opening float, expected drawer, counted cash, over/short).
- Void authorization capture and logging.
- Shift/accountability metrics on manager dashboard.
- CSV export of manager shift report.

### Spec-aligned but not fully implemented yet
- Full manager user CRUD UI for multi-user lifecycle management.
- Account lockout and manager password reset workflow.
- PDF/Excel exports.
- Refund flow and threshold-configurable policy UI.
- Server-side immutable ledger and IP/device capture.

## 2. Functional test matrix

## A) Authentication & authorization
1. Verify manager-protected actions require manager PIN.
2. Verify auth events appear in manager log after attempted authorization.
3. Verify role-based permission checks can be wired through `lib/rbac.ts` helpers.

## B) Shift lifecycle
1. Attempt to add items with no open shift → action blocked.
2. Start shift with opening float → shift status becomes open.
3. Complete sale with open shift → order links to shift ID and operator ID.
4. End shift with counted cash → over/short calculation saved.
5. Verify shift totals update (cash/card/mobile, tips, discounts, voids).

## C) Transaction behavior
1. Cash sale path from cart to checkout success.
2. Card sale path.
3. Hold/resume table while shift is open.
4. Void item under tier threshold in quick cart.
5. Void item requiring manager PIN for table or high-amount item.

## D) Reporting
1. Download manager report CSV and validate totals.
2. Validate shift integrity panel counts.
3. Validate anomaly flags (void ratio + discrepancy count).

## 3. Edge cases
- Opening float is zero.
- Counted cash lower than expected (negative over/short).
- Counted cash higher than expected (positive over/short).
- Attempt open held orders while shift closed.
- Attempt checkout while shift closed.
- Rapid successive void requests.

## 4. Non-functional targets
- Core cashier path should remain <= 3 interactions for common actions.
- No blocking errors during navigation between POS and Manager view.
- Build must pass before deploy.

## 5. Pre-release command checklist
- `npm run verify:e2e-hooks`
- `npm run build`

## 6. Recommended next build milestones
1. Add username/password login screen and session lifecycle.
2. Enforce lockout after repeated failed logins.
3. Add manager user CRUD UI using existing user/role stores.
4. Add refund workflow with manager authorization + audit record.
5. Add PDF/Excel report export pipeline.
