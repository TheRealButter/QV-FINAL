# Access Control + Shift Isolation Flow

This POS follows a **role-based + scope-based** model inspired by production restaurant systems (e.g., Square for Restaurants, Toast, Lightspeed):

## Core principles

1. **Terminal unlock is re-auth, not forced logout**
   - If a user is already on shift and taps profile/unlock, terminal requires PIN re-authentication.
   - Their shift and tables remain assigned to them.

2. **Manager-only privileged actions**
   - Voids always require manager authorization.
   - A void requires:
     - reason capture,
     - manager PIN validation,
     - immutable audit record.

3. **Strict staff data partitioning by owner**
   - Non-manager staff only see:
     - their own held/open tables,
     - their own transaction history.
   - Manager sees all tables/orders and operator ownership context.

4. **Shift-bound ownership**
   - New held tables are assigned to current authenticated user.
   - Settled orders retain `operatorUserId`/`assignedToUserId` for reporting and traceability.

## Scenario behavior

- Waiter 1 logs in and opens tables -> tables are owned by Waiter 1.
- Waiter 2 logs in on same terminal -> unlocks with own PIN, sees only Waiter 2 tables/history.
- Manager logs in -> can see all open tables, including ownership and totals.

## Security posture

- Least privilege by default for waiter/cashier roles.
- Privilege escalation only through explicit manager PIN.
- Audit trail on shift lifecycle and void authorization.


## Navigation gate (Setup / Stock / Insights)

- Non-manager users must pass a manager PIN gate before opening **Setup**, **Stock**, or **Insights**.
- This check does not force staff logout; it is an in-session manager authorization event.
- Managers can access these views directly without extra prompts.
