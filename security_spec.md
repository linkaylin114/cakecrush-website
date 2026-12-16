# Cake Crush Admin Portal v1.0 — Security & RBAC Specification

## 1. Roles & Identity
- **Sign-in**: username + password (Firebase Auth Email/Password) or Google. A username `x` is stored as `x@cakecrush.local`. Staff logins are created by a Central Admin from the admin portal; staff pick their working branch on the login screen and must be assigned to it.
- **Bootstrap Central Admin**: `admin@cakecrush.local` signed in with the `password` provider, or `linkaylin411@gmail.com` via Google (`email_verified == true`). Create the `admin` user in Firebase Console before deploying the rules so nobody can register it first.
- **Staff Roles** (stored in `/staffAccounts/{uid}`):
  - `central_admin`: Full read/write across all operational collections, product master, pricing config, tags, collections, accessories, website content/drafts, media, branches, staff accounts/invites, all order/event requests, and audit logs.
  - `branch_manager`: Read active staff profile; manage `branchInventory` for assigned `branchIds`; create/read `inventoryLogs` for assigned `branchIds`; read/update `orderRequests` assigned to their `branchIds` or unassigned (`assignedBranchId == ''`), including status updates, branch assignment, and final sales quotes. Blocked from editing products, pricingConfig, tags, collections, accessories, siteContent, branches, or staffAccounts.
  - `branch_staff`: Read active staff profile; update `branchInventory` quantities/active/syncStatus for assigned `branchIds` (never `overridePriceVnd`); create/read `inventoryLogs` for assigned `branchIds`; read/update operational status/notes on permitted `orderRequests` (assigned to their `branchIds`; unassigned requests are not visible), without mutating `quoteHistory` or `confirmedOrderCode`. Strictly blocked from products, pricingConfig, tags, collections, accessories, siteContent, branches, or staffAccounts.
- **Unauthenticated Customers**:
  - Read published products (`status == 'published'`), branches, tagConfig, branchInventory, collections, accessories, pricingConfig, published siteContent, mediaAssets.
  - Submit new `orderRequests/{requestCode}` (always forced to `reviewStatus == 'awaiting_sales_review'`, never auto-confirmed) and corresponding sanitized `orderRequestReceipts/{requestCode}` (no raw phone/address).
  - Read single `orderRequestReceipts/{requestCode}` by exact code (list denied) so customers can track status on `/yeu-cau/:code` without exposing PII.

## 2. PII & Split-Collection Isolation
- Customer full phone numbers and street addresses exist ONLY in `/orderRequests/{requestCode}` (never readable by unauthenticated users or non-authorized branches).
- Staff emails and roles exist ONLY in `/staffAccounts/{uid}` and `/staffInvites/{inviteId}` (readable only by owner or `central_admin`).
- Public tracking uses `/orderRequestReceipts/{requestCode}` which stores only `maskedPhone`, display name, status, and non-sensitive quote info, with `allow list: if false`.

## 3. Data Integrity & Immutability
- Every collection enforces strict schema validation (`isValid*`), string length bounds, and non-negative numeric invariants (`onHandQty >= 0`, `reservedQty >= 0`, `priceVnd >= 0`).
- Every update restricts mutable fields via `request.resource.data.diff(resource.data).affectedKeys().hasOnly([...])`.
- `inventoryLogs` and `auditLogs` are append-only (`allow update, delete: if false`).
- Self-privilege escalation is impossible: a user can only self-create `/staffAccounts/{uid}` if they are the bootstrap admin login OR they hold an active `/staffInvites/{email}` document whose `role` and `branchIds` match the created document exactly.

## Editable role permissions (`rolePermissions/current`)

Central Admin ticks what `branch_manager` and `branch_staff` may do (Admin › Phân quyền & Audit › Quyền theo vai trò). The role descriptions above are the defaults, used until a matrix is saved. `firestore.rules` enforces every key through `can(key, managerDefault, staffDefault)`; keys and defaults must match `src/config/permissions.ts`.

- Branch scope always applies: a ticked permission never reaches another branch's orders or inventory.
- Not editable, always Central Admin only: staff accounts, invites, branches, and `rolePermissions` itself.
- `viewDashboard` only hides the tab; the dashboard has no data of its own.
