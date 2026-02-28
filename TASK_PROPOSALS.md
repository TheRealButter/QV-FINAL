# Codebase Issue Sweep: Proposed Tasks

## 1) Typo fix task
**Issue found:** Customer-facing copy uses `pro-forma` while the codebase and prop naming use `proforma` (without hyphen), creating inconsistent terminology.

- Evidence: `isProforma` prop in `components/CheckoutSuccess.tsx` versus rendered string `The pro-forma has been generated...`.
- Proposed task: Standardize this copy to `proforma` in the success modal text.
- Why this matters: Keeps language consistent in UI and avoids confusion for staff training/docs.
- Suggested acceptance criteria:
  - The modal text reads `The proforma has been generated for client review and verification.`
  - No other UI strings use the hyphenated variant.

## 2) Bug fix task
**Issue found:** Toggling an item from infinite stock (`-1`) back to finite stock can leave `isAvailable: true` while stock is set to `0`, creating a contradictory inventory state.

- Evidence: In `views/InventoryView.tsx`, `toggleInfiniteStock` sets `stockCount` to `0` when disabling infinite stock, but keeps `isAvailable` as `item.isAvailable`.
- Proposed task: Ensure availability is derived from resulting stock when switching to finite mode (`isAvailable: false` when stock becomes `0`).
- Why this matters: Prevents out-of-stock items from remaining sellable in POS.
- Suggested acceptance criteria:
  - Switching infinite -> finite yields `stockCount = 0` and `isAvailable = false`.
  - Switching finite -> infinite yields `stockCount = -1` and `isAvailable = true`.

## 3) Code comment / documentation discrepancy task
**Issue found:** Several comments say "Fix: Implement missing ..." even though the functions already exist and are active code paths.

- Evidence:
  - `db.ts`: comments above `getTodayOrders` and `clearAllData`.
  - `components/ManagerDashboard.tsx`: comment above `handlePriceChange`.
- Proposed task: Remove or rewrite stale "Fix:" comments to describe current behavior instead of historical patch notes.
- Why this matters: Reduces maintenance confusion and avoids implying unresolved defects.
- Suggested acceptance criteria:
  - No stale "Fix:" comments remain in those locations.
  - Replacement comments (if any) explain current intent, not past incident context.

## 4) Test improvement task
**Issue found:** The repository has no automated test script or regression tests, leaving key inventory state transitions unguarded.

- Evidence: `package.json` has no `test` script and no test dependencies.
- Proposed task: Add a small Vitest test suite focused on inventory state transitions and checkout stock behavior.
- Why this matters: Catches regressions in high-risk POS logic before deployment.
- Suggested acceptance criteria:
  - `npm test` runs in CI/local.
  - At minimum, add tests for:
    - infinite/finite stock toggle behavior,
    - checkout stock decrement and availability updates for finite items,
    - invariant that `stockCount === 0` implies `isAvailable === false` for finite-stock items.
