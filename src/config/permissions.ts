import type { StaffAccount } from '../types/admin';

/**
 * Per-role permissions that Central Admin edits in "Phân quyền & Audit".
 * Stored in Firestore at rolePermissions/current. The same keys and defaults
 * are enforced in firestore.rules (function can) — change both together.
 * Central Admin always has everything.
 */
export type ConfigurableRole = 'branch_manager' | 'branch_staff';

export type PermissionKey =
  | 'viewDashboard'
  | 'viewOrders'
  | 'viewUnassignedOrders'
  | 'updateOrders'
  | 'quoteOrders'
  | 'deleteOrders'
  | 'updateInventory'
  | 'createDailyCakes'
  | 'approveDailyCakes'
  | 'deleteInventory'
  | 'manageProducts'
  | 'manageTags'
  | 'manageCollections'
  | 'manageConfig'
  | 'manageContent'
  | 'manageMedia'
  | 'viewAllAuditLogs';

export type PermissionSet = Record<PermissionKey, boolean>;

export interface RolePermissionsDocument {
  id: 'current';
  branch_manager: PermissionSet;
  branch_staff: PermissionSet;
}

export interface PermissionRow {
  key: PermissionKey;
  label: string;
  note?: string;
  /** Only effective while the parent permission is ticked. */
  requires?: PermissionKey;
  managerDefault: boolean;
  staffDefault: boolean;
}

export const PERMISSION_GROUPS: Array<{ title: string; rows: PermissionRow[] }> = [
  {
    title: 'Đơn hàng',
    rows: [
      {
        key: 'viewDashboard',
        label: 'Dashboard',
        note: 'Số liệu của chi nhánh mình',
        managerDefault: true,
        staffDefault: true,
      },
      {
        key: 'viewOrders',
        label: 'Xem yêu cầu đặt bánh & Cake Events',
        note: 'Đơn của chi nhánh mình',
        managerDefault: true,
        staffDefault: true,
      },
      {
        key: 'viewUnassignedOrders',
        label: 'Xem đơn chưa gán chi nhánh',
        note: 'Thường là đơn giao tận nơi và đơn tiệc, có tên và số điện thoại khách',
        requires: 'viewOrders',
        managerDefault: true,
        staffDefault: false,
      },
      {
        key: 'updateOrders',
        label: 'Đổi trạng thái, gán người phụ trách, ghi chú, chuyển chi nhánh',
        requires: 'viewOrders',
        managerDefault: true,
        staffDefault: true,
      },
      {
        key: 'quoteOrders',
        label: 'Báo giá, chốt giá, tạo mã đơn chốt',
        requires: 'viewOrders',
        managerDefault: true,
        staffDefault: false,
      },
      {
        key: 'deleteOrders',
        label: 'Xoá đơn',
        note: 'Xoá vĩnh viễn, không khôi phục được',
        requires: 'viewOrders',
        managerDefault: false,
        staffDefault: false,
      },
    ],
  },
  {
    title: 'Tồn kho chi nhánh',
    rows: [
      {
        key: 'updateInventory',
        label: 'Số lượng, bật/tắt bán, ảnh và ghi chú',
        note: 'Gồm cả thêm bánh từ Sản phẩm (Master)',
        managerDefault: true,
        staffDefault: true,
      },
      {
        key: 'createDailyCakes',
        label: 'Bánh mới trong ngày: tạo, sửa, gửi duyệt',
        managerDefault: true,
        staffDefault: true,
      },
      {
        key: 'approveDailyCakes',
        label: 'Bánh mới trong ngày: duyệt lên web',
        note: 'Bánh của chi nhánh mình',
        managerDefault: false,
        staffDefault: false,
      },
      {
        key: 'deleteInventory',
        label: 'Xoá dòng tồn kho',
        managerDefault: false,
        staffDefault: false,
      },
    ],
  },
  {
    title: 'Danh mục, dùng chung mọi chi nhánh',
    rows: [
      {
        key: 'manageProducts',
        label: 'Sản phẩm (Master)',
        note: 'Gồm cả giá bán trên web',
        managerDefault: false,
        staffDefault: false,
      },
      { key: 'manageTags', label: 'Product Tags', managerDefault: false, staffDefault: false },
      { key: 'manageCollections', label: 'Bộ sưu tập', managerDefault: false, staffDefault: false },
      {
        key: 'manageConfig',
        label: 'Cấu hình & Phụ kiện',
        managerDefault: false,
        staffDefault: false,
      },
    ],
  },
  {
    title: 'Website & Hệ thống',
    rows: [
      {
        key: 'manageContent',
        label: 'Nội dung Website',
        note: 'Gồm cả link Zalo, Messenger, Instagram và bài viết Tin tức',
        managerDefault: false,
        staffDefault: false,
      },
      { key: 'manageMedia', label: 'Media Library', managerDefault: false, staffDefault: false },
      {
        key: 'viewAllAuditLogs',
        label: 'Xem nhật ký thao tác toàn hệ thống',
        managerDefault: false,
        staffDefault: false,
      },
    ],
  },
];

/** Always Central Admin only: granting these would let a role raise its own access. */
export const LOCKED_PERMISSION_LABELS = [
  'Phân quyền: tài khoản, vai trò, chi nhánh',
  'Nút "Đồng bộ dữ liệu gốc"',
];

const ALL_ROWS = PERMISSION_GROUPS.flatMap((g) => g.rows);

export function defaultPermissions(role: ConfigurableRole): PermissionSet {
  return Object.fromEntries(
    ALL_ROWS.map((r) => [r.key, role === 'branch_manager' ? r.managerDefault : r.staffDefault])
  ) as PermissionSet;
}

export function normalizeRolePermissions(
  raw?: Partial<Record<ConfigurableRole, Partial<PermissionSet>>> | null
): RolePermissionsDocument {
  return {
    id: 'current',
    branch_manager: { ...defaultPermissions('branch_manager'), ...raw?.branch_manager },
    branch_staff: { ...defaultPermissions('branch_staff'), ...raw?.branch_staff },
  };
}

export function isPermissionOn(set: PermissionSet, key: PermissionKey): boolean {
  const parent = ALL_ROWS.find((r) => r.key === key)?.requires;
  return set[key] === true && (!parent || set[parent] === true);
}

export function hasPermission(staff: StaffAccount, key: PermissionKey): boolean {
  if (staff.role === 'central_admin') return true;
  return isPermissionOn(staff.permissions ?? defaultPermissions(staff.role), key);
}
