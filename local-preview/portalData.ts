/** Local stand-in for the staff-only data calls the Admin Portal itself makes. Nothing is read or written. */
import { normalizeRolePermissions, RolePermissionsDocument } from '../src/config/permissions';
import type { StaffAccount } from '../src/types/admin';

export * from '../src/services/firestoreSync';

const account: StaffAccount = {
  uid: 'local', email: 'local@cakecrush.test', displayName: 'Bản chạy thử', role: 'central_admin',
  branchIds: [], active: true, createdAt: '', updatedAt: '',
};
export const resolveOrClaimStaffAccount = async () => ({ status: 'authorized' as const, account });
export const seedInitialDatabaseIfEmpty = async () => ({ seededCollections: [] as string[] });
export function subscribeRolePermissions(onChange: (doc: RolePermissionsDocument) => void) {
  onChange(normalizeRolePermissions());
  return () => {};
}
export const subscribeStaffOperationalData = () => () => {};
