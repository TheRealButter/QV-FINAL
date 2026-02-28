# Enterprise POS Implementation Prompt (Tailored for point-of-sales-six)

Use this directive when extending this platform:

## Objective
Refactor and maintain the POS as a **three-layer enterprise flow**:
1. Authentication Session (login/logout/user switching)
2. Shift Session (open/close/cash reconciliation)
3. Register Session (terminal binding per shift)

## Non-negotiable rules
- Never allow manual role selection before authentication.
- Role and permissions must be derived from authenticated user account.
- Logout must not auto-close shift.
- Restricted actions must require manager authorization and be audit logged.
- Every sale/void/refund action must be linked to both `shiftId` and `operatorUserId`.

## Required Flow
1. App launches in locked mode.
2. User signs in via username/password or PIN.
3. System creates a user session and loads RBAC permissions.
4. If no open shift for this user, display **Start Shift** modal.
5. Start Shift requires opening float + register selection.
6. POS becomes active only when shift status is `open`.
7. Shift close requires counted cash, reconciliation, and audit log.

## Multi-user and override behavior
- Add **Switch User** entry point from terminal header.
- Support same-terminal multi-user operations with independent shift records.
- Manager override should approve sensitive actions without permanently replacing cashier context.

## Audit actions (minimum)
- LOGIN
- LOGOUT
- SHIFT_OPEN
- SHIFT_CLOSE
- VOID_AUTHORIZED
- REFUND_AUTHORIZED
- PRICE_OVERRIDE

## Technical constraints
- Enforce permissions in UI and business logic paths.
- Persist events through IndexedDB stores used by this codebase.
- Keep manager dashboards reportable by role, shift, and discrepancy metrics.

