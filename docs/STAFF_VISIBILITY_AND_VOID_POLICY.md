# Staff Visibility & Void Authorization Policy

## Objectives
- Prevent cross-staff access to active tables and in-progress transactions.
- Require manager identity verification (PIN + reason) for every void.
- Give managers a complete floor view with ownership accountability.

## Operational Rules
1. **Staff scoped access (default):** waiters/cashiers see only records where `assignedToUserId` or `operatorUserId` equals their profile.
2. **Manager global access:** manager role can view all active tables, history, and owner attribution.
3. **Void control:** all item/table voids require:
   - captured reason code + note when required,
   - manager profile PIN validation,
   - audit event with amount impact and scope.
4. **Shift ownership:** held table ownership remains linked to the current operator unless explicitly transferred.

## Flow Inspiration from Leading POS Patterns
Common behavior across enterprise POS products (e.g. restaurant-first systems such as Toast, Square for Restaurants, and Lightspeed Restaurant):
- Server-specific floor views by default.
- Supervisor approval gates for destructive actions (void/refund/discount overrides).
- Mandatory reason capture for auditability.
- Clear table ownership and transfer actions for shift handover.

## UX Recommendations
- Show "My Tables" label for staff users and "All Tables" label for manager users.
- In manager table view, display owner name and a quick transfer action.
- Keep manager authorization overlays short (reason -> PIN -> success) to minimize service interruption.
- Add nightly audit export of void events grouped by reason and approver.
