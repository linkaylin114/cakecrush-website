import React, { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { StaffAccount } from '../../types/admin';
import {
  ConfigurableRole,
  isPermissionOn,
  LOCKED_PERMISSION_LABELS,
  normalizeRolePermissions,
  PERMISSION_GROUPS,
  PermissionKey,
  RolePermissionsDocument,
} from '../../config/permissions';
import { saveRolePermissions } from '../../services/firestoreSync';

interface RolePermissionsEditorProps {
  staff: StaffAccount;
  rolePermissions: RolePermissionsDocument;
  onToast: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

const ROLES: Array<{ key: ConfigurableRole; label: string }> = [
  { key: 'branch_manager', label: 'Branch Manager' },
  { key: 'branch_staff', label: 'Branch Staff' },
];

const CHECKBOX_CLASS =
  'w-5 h-5 rounded accent-[#000F7F] cursor-pointer disabled:cursor-not-allowed disabled:opacity-40';
const CELL_CLASS = 'px-1.5 sm:px-4 py-3 text-center';

function countChanges(a: RolePermissionsDocument, b: RolePermissionsDocument): number {
  return ROLES.reduce(
    (total, { key }) =>
      total +
      (Object.keys(a[key]) as PermissionKey[]).filter((p) => a[key][p] !== b[key][p]).length,
    0
  );
}

export function RolePermissionsEditor({
  staff,
  rolePermissions,
  onToast,
}: RolePermissionsEditorProps) {
  const [draft, setDraft] = useState(rolePermissions);
  const [saving, setSaving] = useState(false);

  // Follow the saved matrix (first load, or another admin saving)
  useEffect(() => setDraft(rolePermissions), [rolePermissions]);

  const changes = countChanges(draft, rolePermissions);

  const toggle = (role: ConfigurableRole, key: PermissionKey) =>
    setDraft((prev) => ({ ...prev, [role]: { ...prev[role], [key]: !prev[role][key] } }));

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveRolePermissions(staff, draft);
      onToast('Đã lưu phân quyền. Tài khoản đang đăng nhập được áp dụng ngay.', 'success');
    } catch {
      onToast(
        'Không lưu được phân quyền. Kiểm tra mạng và xem Firestore rules mới đã publish chưa.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
        Tick để cấp quyền, bỏ tick để thu quyền, rồi bấm Lưu. Quyền áp dụng cho mọi tài khoản cùng
        vai trò. Branch Manager và Branch Staff luôn chỉ làm việc trong chi nhánh được gán.
      </p>

      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-[#FAF8F5] border-b border-slate-200 text-[11px] font-bold text-slate-600">
              <th scope="col" className="px-3 sm:px-4 py-3">
                Quyền
              </th>
              {['Central Admin', ...ROLES.map((r) => r.label)].map((label) => (
                <th key={label} scope="col" className={`${CELL_CLASS} w-[68px] sm:w-36`}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>

          {PERMISSION_GROUPS.map((group) => (
            <tbody key={group.title}>
              <tr className="border-t border-slate-200">
                <th
                  colSpan={4}
                  scope="colgroup"
                  className="px-3 sm:px-4 pt-4 pb-2 text-sm font-extrabold text-[#000F7F]"
                >
                  {group.title}
                </th>
              </tr>
              {group.rows.map((row) => (
                <tr key={row.key} className="border-t border-slate-100">
                  <td className={`py-3 pr-2 ${row.requires ? 'pl-6 sm:pl-9' : 'pl-3 sm:pl-4'}`}>
                    <p className="font-semibold text-slate-800">{row.label}</p>
                    {row.note && <p className="text-[11px] text-slate-500 mt-0.5">{row.note}</p>}
                  </td>
                  <td className={CELL_CLASS}>
                    <input
                      type="checkbox"
                      checked
                      disabled
                      readOnly
                      aria-label={`Central Admin: ${row.label}`}
                      className={CHECKBOX_CLASS}
                    />
                  </td>
                  {ROLES.map((role) => (
                    <td key={role.key} className={CELL_CLASS}>
                      <input
                        type="checkbox"
                        checked={isPermissionOn(draft[role.key], row.key)}
                        disabled={saving || (!!row.requires && !draft[role.key][row.requires])}
                        onChange={() => toggle(role.key, row.key)}
                        aria-label={`${role.label}: ${row.label}`}
                        className={CHECKBOX_CLASS}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          ))}

          <tbody>
            {LOCKED_PERMISSION_LABELS.map((label) => (
              <tr key={label} className="border-t border-slate-100">
                <td className="px-3 sm:px-4 py-3 font-semibold text-slate-800">{label}</td>
                <td className={CELL_CLASS}>
                  <input
                    type="checkbox"
                    checked
                    disabled
                    readOnly
                    aria-label={`Central Admin: ${label}`}
                    className={CHECKBOX_CLASS}
                  />
                </td>
                <td colSpan={2} className={`${CELL_CLASS} text-[11px] text-slate-500`}>
                  <Lock className="w-3 h-3 inline mr-1" />
                  Chỉ Central Admin
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-2xl px-4 py-3 text-xs shadow-sm">
        <button
          type="button"
          disabled={saving}
          onClick={() => setDraft(normalizeRolePermissions())}
          className="px-3 py-2 rounded-xl border border-slate-200 font-bold text-slate-600 hover:border-[#000F7F] disabled:opacity-40"
        >
          Về mặc định
        </button>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-slate-500" aria-live="polite">
            {changes > 0 ? `${changes} thay đổi chưa lưu` : 'Chưa có thay đổi'}
          </span>
          <button
            type="button"
            disabled={saving || changes === 0}
            onClick={() => setDraft(rolePermissions)}
            className="px-3 py-2 rounded-xl border border-slate-200 font-bold text-slate-600 hover:border-[#000F7F] disabled:opacity-40"
          >
            Huỷ
          </button>
          <button
            type="button"
            disabled={saving || changes === 0}
            onClick={handleSave}
            className="px-4 py-2 rounded-xl bg-[#000F7F] text-white font-bold hover:bg-[#F0547A] disabled:opacity-40 transition-colors"
          >
            {saving ? 'Đang lưu...' : 'Lưu phân quyền'}
          </button>
        </div>
      </div>
    </div>
  );
}
