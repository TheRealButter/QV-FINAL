# Enterprise RBAC + Shift-Aware POS Architecture (v2.0)

This document turns the requested enterprise-grade requirements into an implementation-ready blueprint for this codebase.

## 1) Core Principles

All financial actions must be:
- Authenticated
- Role-validated
- Shift-bound
- Logged
- Reportable
- Auditable

### Invariants

1. No anonymous transactions.
2. Every sale belongs to an active shift.
3. Every shift belongs to an authenticated user.
4. Sensitive changes are immutable and audit logged.
5. Closed financial records cannot be silently edited.

## 2) Roles and Permission Matrix

### Built-in roles
- `manager`
- `cashier`
- `waiter`
- `bartender`
- `barista`

### Extensibility
- Support manager-defined custom roles with permission overrides.

### Permission model
- Use explicit permission keys (deny by default).
- Evaluate permissions from role defaults + custom overrides.

Permission keys included in the code model:
- `user:create`, `user:update`, `user:delete`, `user:reset_password`
- `role:assign`, `settings:update`
- `shift:open`, `shift:close`, `shift:approve`, `shift:lock`
- `sale:create`, `sale:void`, `sale:refund`, `sale:discount`, `sale:override`
- `report:self`, `report:all`, `export:financial`
- `audit:read`

## 3) Shift Lifecycle

Shift states:
- `open`
- `pending_approval`
- `closed`
- `locked`

Required flow:
1. User login.
2. Check for unresolved previous shift.
3. User starts shift and enters opening float.
4. Transactions occur only while shift is `open`.
5. User ends shift and enters drawer count.
6. System calculates expected cash and over/short.
7. Shift becomes `pending_approval` or `closed` based on policy.
8. Manager may lock approved shifts.

## 4) Data Contracts

Implemented in `types.ts`:
- User entities, role entities, and security metadata.
- Shift record and cash-up summary structure.
- Session record with expiry and idle timeout support.
- Audit event structure with before/after payload support.

## 5) Audit Strategy

All sensitive actions must create an immutable audit entry with:
- Actor user ID
- Action
- Timestamp
- Shift ID/session ID
- Optional IP and device ID
- Optional before/after values

Examples:
- Voids/refunds/discount overrides
- Role or permission changes
- User lifecycle actions
- Shift modifications
- Password reset attempts

## 6) Reporting Requirements

### Staff shift report
- Shift times, duration
- Sales breakdown by payment type
- Tips, voids, discounts, refunds
- Expected vs actual drawer
- Over/short amount

### Manager analytics
- User/role/date/shift filtering
- Sales per hour, average ticket
- Void/refund ratios
- Attendance and discrepancy trends

### Store-wide report
- Daily/weekly/monthly/custom range
- Revenue, tips, discounts, refunds, voids
- Payment type mix
- Sales by staff and category
- Export to PDF/CSV/Excel

## 7) Fraud and Control Logic

- Tiered void thresholds (small amount allowed, high amount requires manager).
- Refunds require manager authorization.
- Auto flags for void spikes, rapid refunds, and repeated cash mismatches.

## 8) Security Controls

- Argon2id password hashing (preferred) with configurable params.
- API/UI middleware permission checks.
- Session TTL + idle timeout auto-logout.
- Login rate limiting + lockout policy.
- Soft delete users (never hard-delete from history).
- Encrypted transport (HTTPS) and encrypted sensitive fields where applicable.

## 9) Recommended Delivery Plan

### Phase 1 (Foundation)
- Add RBAC, user, shift, session, and audit data models (done in this repo).
- Add IndexedDB stores and helper APIs for those models (done in this repo).
- Introduce central permission-check utility and guard points.

### Phase 2 (Workflow)
- Replace static manager PIN gate with user login/session.
- Require active shift for all order mutations.
- Implement open/close shift UI and reconciliation summary.

### Phase 3 (Controls + Reporting)
- Add tiered void/refund approvals.
- Build staff and manager report screens + exports.
- Add anomaly flagging and discrepancy trend widgets.

### Phase 4 (Enterprise extensions)
- Multi-location hierarchy.
- Payroll/tip pooling integrations.
- Offline sync conflict handling.
- AI-assisted fraud anomaly scoring.
