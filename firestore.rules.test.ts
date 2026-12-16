/**
 * Security Rules Specification & Verification Matrix for Cake Crush Admin Portal v1.0
 *
 * 1. Default Deny:
 *    - Any unspecified collection path is denied for both read and write.
 *
 * 2. RBAC & Anti-Privilege Escalation (/staffAccounts/{uid}, /staffInvites/{inviteId}):
 *    - Anonymous user reading /staffAccounts -> DENIED.
 *    - Authenticated non-staff trying to self-assign role: 'central_admin' -> DENIED (unless bootstrap admin login or matching active invite).
 *    - Branch staff trying to escalate own role or branchIds via update -> DENIED.
 *    - Branch staff listing /staffAccounts -> DENIED.
 *    - Central admin creating/updating staff invites and staff accounts -> ALLOWED.
 *
 * 3. PII Isolation (/orderRequests/{requestCode} vs /orderRequestReceipts/{requestCode}):
 *    - Anonymous user reading or listing /orderRequests -> DENIED.
 *    - Anonymous user creating /orderRequests with reviewStatus == 'confirmed_by_sales' -> DENIED.
 *    - Anonymous user creating /orderRequests with reviewStatus == 'awaiting_sales_review' -> ALLOWED.
 *    - Anonymous user getting /orderRequestReceipts/{code} -> ALLOWED (non-PII only).
 *    - Anonymous user listing /orderRequestReceipts -> DENIED.
 *    - Branch manager/staff reading /orderRequests assigned to a different branch -> DENIED.
 *    - Branch manager/staff reading /orderRequests assigned to their branch -> ALLOWED.
 *    - Branch manager reading unassigned ('') /orderRequests -> ALLOWED; branch staff -> DENIED.
 *    - Branch staff attempting to mutate quoteHistory or confirmedOrderCode -> DENIED.
 *    - Branch manager updating quoteHistory and reviewStatus on assigned branch request -> ALLOWED.
 *
 * 4. Inventory Scope & Non-Negative Quantities (/branchInventory/{itemId}, /inventoryLogs/{logId}):
 *    - Branch staff updating onHandQty >= 0 for their assigned branch -> ALLOWED.
 *    - Branch staff updating onHandQty < 0 -> DENIED.
 *    - Branch staff setting or changing overridePriceVnd -> DENIED; branch manager -> ALLOWED.
 *    - Branch staff updating inventory for an unassigned branch -> DENIED.
 *    - Any user updating or deleting /inventoryLogs -> DENIED (immutable).
 *
 * 5. Central-Admin-Only Catalog & Content:
 *    - Branch manager/staff creating/updating /products, /pricingConfig, /tagConfig, /collections, /accessories, /siteContent, /siteContentDrafts, /branches -> DENIED.
 *    - Anonymous user reading draft or hidden /products -> DENIED; reading published /products -> ALLOWED.
 *    - Anonymous user reading /siteContentDrafts -> DENIED; reading /siteContent -> ALLOWED.
 *    - Any user updating or deleting /auditLogs -> DENIED (immutable).
 */
export const SECURITY_RULES_TEST_CASES = [
  'deny_default_unspecified_paths',
  'deny_anonymous_read_order_requests',
  'allow_anonymous_create_pending_order_request',
  'deny_anonymous_create_confirmed_order_request',
  'allow_anonymous_get_sanitized_receipt',
  'deny_anonymous_list_sanitized_receipts',
  'deny_self_privilege_escalation_staff_accounts',
  'allow_branch_staff_update_assigned_branch_inventory',
  'deny_branch_staff_negative_inventory',
  'deny_branch_staff_update_other_branch_inventory',
  'deny_branch_staff_edit_products_pricing_content',
  'deny_branch_staff_edit_order_quotes',
  'deny_branch_staff_read_unassigned_order_requests',
  'deny_branch_staff_set_override_price',
  'allow_branch_manager_edit_assigned_branch_order_quotes',
  'deny_update_delete_audit_and_inventory_logs',
] as const;
