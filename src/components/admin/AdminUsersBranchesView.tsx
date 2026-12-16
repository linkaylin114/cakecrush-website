import React, { useState } from 'react';
import { History, ListChecks, Plus, Shield, Store, Trash2, UserPlus } from 'lucide-react';
import {
  AuditLogRecord,
  BranchRecord,
  STAFF_ROLE_LABELS,
  StaffAccount,
  StaffInvite,
  StaffRole,
} from '../../types/admin';
import {
  createStaffAccountByAdmin,
  deleteStaffInviteByAdmin,
  saveBranchDoc,
  saveStaffAccountByAdmin,
  saveStaffInviteByAdmin,
  slugifyId,
} from '../../services/firestoreSync';
import { RolePermissionsDocument } from '../../config/permissions';
import { RolePermissionsEditor } from './RolePermissionsEditor';
import {
  isValidStaffUsername,
  normalizeStaffUsername,
  staffEmailToUsername,
} from '../../firebase';

interface AdminUsersBranchesViewProps {
  staff: StaffAccount;
  staffAccounts: StaffAccount[];
  staffInvites: StaffInvite[];
  branches: BranchRecord[];
  auditLogs: AuditLogRecord[];
  rolePermissions: RolePermissionsDocument;
  onToast: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

export function AdminUsersBranchesView({
  staff,
  staffAccounts,
  staffInvites,
  branches,
  auditLogs,
  rolePermissions,
  onToast,
}: AdminUsersBranchesViewProps) {
  // Other roles only get here to read the audit log
  const isCentral = staff.role === 'central_admin';
  const [subTab, setSubTab] = useState<'staff' | 'permissions' | 'branches' | 'audit'>(
    isCentral ? 'staff' : 'audit'
  );

  // New staff account form: username/password login or Google email invite
  const [accountType, setAccountType] = useState<'password' | 'google'>('password');
  const [inviteEmail, setInviteEmail] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState<StaffRole>('branch_staff');
  const [inviteBranches, setInviteBranches] = useState<string[]>(
    () => (branches[0] ? [branches[0].id] : [])
  );
  const [saving, setSaving] = useState(false);

  // Branch edit form
  const [newBranchName, setNewBranchName] = useState('');
  const [newBranchAddress, setNewBranchAddress] = useState('');
  const [newBranchDistrict, setNewBranchDistrict] = useState('Hải Châu');

  // Audit filter
  const [auditEntityFilter, setAuditEntityFilter] = useState<string>('all');

  const toggleInviteBranch = (branchId: string) => {
    setInviteBranches((prev) =>
      prev.includes(branchId) ? prev.filter((id) => id !== branchId) : [...prev, branchId]
    );
  };

  const handleCreateGoogleInvite = async () => {
    const cleanEmail = inviteEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      onToast('Vui lòng nhập email Google hợp lệ.', 'error');
      return;
    }
    if (inviteRole !== 'central_admin' && inviteBranches.length === 0) {
      onToast('Vui lòng chọn ít nhất 1 chi nhánh cho vai trò chi nhánh.', 'error');
      return;
    }
    setSaving(true);
    try {
      await saveStaffInviteByAdmin(staff, {
        email: cleanEmail,
        displayName: inviteName.trim() || cleanEmail.split('@')[0],
        role: inviteRole,
        branchIds:
          inviteRole === 'central_admin' ? branches.map((b) => b.id) : inviteBranches,
        active: true,
        createdAt: new Date().toISOString(),
      });
      setInviteEmail('');
      setInviteName('');
      onToast(
        `Đã cấp quyền cho ${cleanEmail}. Nhân sự chọn chi nhánh rồi bấm "Đăng nhập bằng Google" tại /admin để kích hoạt.`,
        'success'
      );
    } catch {
      onToast('Không thể cấp quyền cho email Google này.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (accountType === 'google') {
      await handleCreateGoogleInvite();
      return;
    }
    const username = normalizeStaffUsername(newUsername);
    if (!isValidStaffUsername(username)) {
      onToast(
        'Tên đăng nhập 2–40 ký tự, chỉ gồm chữ thường không dấu, số, dấu chấm, gạch dưới hoặc gạch ngang.',
        'error'
      );
      return;
    }
    if (newPassword.length < 6) {
      onToast('Mật khẩu cần tối thiểu 6 ký tự.', 'error');
      return;
    }
    if (inviteRole !== 'central_admin' && inviteBranches.length === 0) {
      onToast('Vui lòng chọn ít nhất 1 chi nhánh cho vai trò chi nhánh.', 'error');
      return;
    }
    setSaving(true);
    try {
      await createStaffAccountByAdmin(staff, {
        username,
        password: newPassword,
        displayName: inviteName,
        role: inviteRole,
        branchIds:
          inviteRole === 'central_admin' ? branches.map((b) => b.id) : inviteBranches,
      });
      setNewUsername('');
      setNewPassword('');
      setInviteName('');
      onToast(
        `Đã tạo tài khoản "${username}". Gửi tên đăng nhập và mật khẩu cho nhân sự để đăng nhập tại /admin.`,
        'success'
      );
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      onToast(
        code === 'auth/email-already-in-use'
          ? `Tên đăng nhập "${username}" đã tồn tại.`
          : code === 'auth/weak-password'
            ? 'Mật khẩu quá yếu, cần tối thiểu 6 ký tự.'
            : code === 'auth/operation-not-allowed'
              ? 'Chưa bật đăng nhập Email/Password trong Firebase Authentication.'
              : 'Không thể tạo tài khoản nhân sự.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateStaffAccount = async (
    account: StaffAccount,
    patch: Partial<Pick<StaffAccount, 'role' | 'branchIds' | 'active'>>
  ) => {
    setSaving(true);
    try {
      await saveStaffAccountByAdmin(staff, {
        ...account,
        ...patch,
      });
      onToast(`Đã cập nhật quyền cho ${account.email}.`, 'success');
    } catch {
      onToast('Không thể cập nhật tài khoản nhân sự.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBranchName.trim() || !newBranchAddress.trim()) {
      onToast('Vui lòng nhập tên ngắn và địa chỉ chi nhánh.', 'error');
      return;
    }
    const id = slugifyId(newBranchName);
    setSaving(true);
    try {
      await saveBranchDoc(staff, {
        id,
        name: `Cake Crush · ${newBranchName.trim()}`,
        shortName: newBranchName.trim(),
        district: newBranchDistrict.trim() || 'Đà Nẵng',
        address: newBranchAddress.trim(),
        hours: '08:00 – 21:30',
        phone: '0905 999 470',
        active: true,
        sortOrder: branches.length + 1,
      });
      setNewBranchName('');
      setNewBranchAddress('');
      onToast(`Đã thêm chi nhánh ${newBranchName.trim()}.`, 'success');
    } catch {
      onToast('Không thể thêm chi nhánh.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleBranchActive = async (branch: BranchRecord) => {
    setSaving(true);
    try {
      await saveBranchDoc(staff, { ...branch, active: !branch.active });
      onToast(
        `${branch.shortName} đã chuyển sang ${!branch.active ? 'Đang hoạt động' : 'Tạm đóng'}.`,
        'success'
      );
    } catch {
      onToast('Không thể cập nhật trạng thái chi nhánh.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const filteredAuditLogs =
    auditEntityFilter === 'all'
      ? auditLogs
      : auditLogs.filter((l) => l.entityType === auditEntityFilter);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[#000F7F] tracking-tight">
          {isCentral ? 'Tài khoản, Phân quyền chi nhánh & Nhật ký hệ thống' : 'Nhật ký hệ thống'}
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          {isCentral
            ? 'Quản lý 3 vai trò (Central Admin, Branch Manager, Branch Staff), gán nhiều chi nhánh cho 1 tài khoản và kiểm tra Audit Log bất biến.'
            : 'Thao tác của nhân sự trên trang admin. Nhật ký không sửa hoặc xoá được.'}
        </p>
      </div>

      {/* Sub-navigation */}
      {isCentral && <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 text-xs font-bold">
        <button
          type="button"
          onClick={() => setSubTab('staff')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl ${
            subTab === 'staff'
              ? 'bg-[#000F7F] text-white'
              : 'bg-white border border-slate-200 text-slate-600'
          }`}
        >
          <Shield className="w-3.5 h-3.5" />
          <span>Tài khoản ({staffAccounts.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('permissions')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl ${
            subTab === 'permissions'
              ? 'bg-[#000F7F] text-white'
              : 'bg-white border border-slate-200 text-slate-600'
          }`}
        >
          <ListChecks className="w-3.5 h-3.5" />
          <span>Quyền theo vai trò</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('branches')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl ${
            subTab === 'branches'
              ? 'bg-[#000F7F] text-white'
              : 'bg-white border border-slate-200 text-slate-600'
          }`}
        >
          <Store className="w-3.5 h-3.5" />
          <span>Chi nhánh ({branches.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('audit')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl ${
            subTab === 'audit'
              ? 'bg-[#000F7F] text-white'
              : 'bg-white border border-slate-200 text-slate-600'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>Audit Log ({auditLogs.length})</span>
        </button>
      </div>}

      {subTab === 'permissions' && isCentral && (
        <RolePermissionsEditor staff={staff} rolePermissions={rolePermissions} onToast={onToast} />
      )}

      {/* SUBTAB 1: STAFF & INVITES */}
      {subTab === 'staff' && isCentral && (
        <div className="space-y-5">
          {/* Invite Form */}
          <form
            onSubmit={handleCreateAccount}
            className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4 text-xs"
          >
            <h2 className="text-sm font-extrabold text-[#000F7F] flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#F0547A]" />
              <span>Tạo tài khoản nhân sự mới</span>
            </h2>

            <div className="inline-flex rounded-xl border border-slate-200 bg-[#FAF8F5] p-1 font-bold">
              {(
                [
                  ['password', 'Tài khoản mật khẩu'],
                  ['google', 'Email Google'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setAccountType(key)}
                  className={`px-3.5 py-1.5 rounded-lg transition-colors ${
                    accountType === key ? 'bg-[#000F7F] text-white' : 'text-slate-600'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
              {accountType === 'google' ? (
                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-600 mb-1">Email Google *</label>
                  <input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="nhanvien@gmail.com"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
              ) : (
              <>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Tên đăng nhập *</label>
                <input
                  type="text"
                  required
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="VD: minhanh.nuithanh"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Mật khẩu *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              </>
              )}
              <div>
                <label className="block font-bold text-slate-600 mb-1">Tên hiển thị</label>
                <input
                  type="text"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="VD: Minh Anh (Sale Núi Thành)"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Vai trò (RBAC)</label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as StaffRole)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 bg-white font-semibold"
                >
                  <option value="branch_staff">Branch Staff</option>
                  <option value="branch_manager">Branch Manager</option>
                  <option value="central_admin">Central Admin (Toàn quyền hệ thống)</option>
                </select>
              </div>
            </div>

            {inviteRole !== 'central_admin' && (
              <div className="space-y-1.5">
                <p className="font-bold text-slate-600">
                  Chi nhánh được cấp quyền (có thể chọn nhiều chi nhánh):
                </p>
                <div className="flex flex-wrap gap-2">
                  {branches.map((b) => {
                    const checked = inviteBranches.includes(b.id);
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => toggleInviteBranch(b.id)}
                        className={`px-3 py-1.5 rounded-lg border font-semibold transition-colors ${
                          checked
                            ? 'bg-[#000F7F] text-white border-[#000F7F]'
                            : 'bg-white text-slate-600 border-slate-200'
                        }`}
                      >
                        {b.shortName}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#000F7F] text-white font-bold hover:bg-[#F0547A]"
              >
                <Plus className="w-4 h-4" />
                <span>{accountType === 'google' ? 'Cấp quyền email Google' : 'Tạo tài khoản'}</span>
              </button>
            </div>
          </form>

          {/* Pending Invites */}
          {staffInvites.length > 0 && (
            <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 bg-[#FAF8F5]">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Danh sách email đã cấp quyền trước ({staffInvites.length})
                </h3>
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {staffInvites.map((inv) => (
                  <div
                    key={inv.email}
                    className="px-5 py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-bold text-[#000F7F]">
                        {inv.displayName}{' '}
                        <span className="font-mono font-normal text-slate-500">({inv.email})</span>
                      </p>
                      <p className="text-slate-500 mt-0.5">
                        Vai trò: <strong>{STAFF_ROLE_LABELS[inv.role]}</strong> ·{' '}
                        {inv.role === 'central_admin'
                          ? 'Toàn hệ thống'
                          : `${inv.branchIds.length} chi nhánh`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteStaffInviteByAdmin(staff, inv.email)}
                      className="inline-flex items-center gap-1 text-red-600 font-bold hover:underline"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Thu hồi</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Active Staff Accounts */}
          <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 bg-[#FAF8F5]">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Tài khoản nhân sự đang hoạt động ({staffAccounts.length})
              </h3>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              {staffAccounts.map((acc) => {
                const isSelf = acc.uid === staff.uid;
                return (
                  <div key={acc.uid} className="p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-extrabold text-[#000F7F]">
                          {acc.displayName} {isSelf && '(Bạn)'}
                        </p>
                        <p className="font-mono text-slate-500">{staffEmailToUsername(acc.email)}</p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          disabled={isSelf || saving}
                          value={acc.role}
                          onChange={(e) =>
                            handleUpdateStaffAccount(acc, { role: e.target.value as StaffRole })
                          }
                          className="rounded-lg border border-slate-200 px-3 py-1.5 font-bold bg-white disabled:opacity-60"
                        >
                          <option value="central_admin">Central Admin</option>
                          <option value="branch_manager">Branch Manager</option>
                          <option value="branch_staff">Branch Staff</option>
                        </select>

                        {!isSelf && (
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() =>
                              handleUpdateStaffAccount(acc, { active: !acc.active })
                            }
                            className={`px-3 py-1.5 rounded-lg border font-bold ${
                              acc.active
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                : 'border-red-200 bg-red-50 text-red-700'
                            }`}
                          >
                            {acc.active ? 'Đang hoạt động' : 'Đã khóa'}
                          </button>
                        )}
                      </div>
                    </div>

                    {acc.role !== 'central_admin' && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-slate-500 mr-1">Chi nhánh:</span>
                        {branches.map((b) => {
                          const has = acc.branchIds.includes(b.id);
                          return (
                            <button
                              key={b.id}
                              type="button"
                              disabled={saving}
                              onClick={() => {
                                const nextIds = has
                                  ? acc.branchIds.filter((id) => id !== b.id)
                                  : [...acc.branchIds, b.id];
                                void handleUpdateStaffAccount(acc, { branchIds: nextIds });
                              }}
                              className={`px-2.5 py-1 rounded-lg border font-semibold ${
                                has
                                  ? 'bg-[#FFE6EC] text-[#000F7F] border-[#F0547A]/40'
                                  : 'bg-white text-slate-400 border-slate-200'
                              }`}
                            >
                              {b.shortName}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: BRANCHES */}
      {subTab === 'branches' && isCentral && (
        <div className="space-y-5 text-xs">
          <form
            onSubmit={handleAddBranch}
            className="bg-white border border-slate-200/90 rounded-2xl p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label className="block font-bold text-slate-600 mb-1">Tên ngắn chi nhánh *</label>
              <input
                type="text"
                value={newBranchName}
                onChange={(e) => setNewBranchName(e.target.value)}
                placeholder="VD: Phan Đăng Lưu"
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-bold text-slate-600 mb-1">Địa chỉ đầy đủ *</label>
              <input
                type="text"
                value={newBranchAddress}
                onChange={(e) => setNewBranchAddress(e.target.value)}
                placeholder="VD: 120 Phan Đăng Lưu, Hải Châu, Đà Nẵng"
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newBranchDistrict}
                onChange={(e) => setNewBranchDistrict(e.target.value)}
                placeholder="Quận"
                className="w-28 rounded-xl border border-slate-200 px-3 py-2"
              />
              <button
                type="submit"
                disabled={saving}
                className="flex-1 px-4 py-2 rounded-xl bg-[#000F7F] text-white font-bold hover:bg-[#F0547A]"
              >
                Thêm
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200/90 rounded-2xl divide-y divide-slate-100">
            {branches.map((b) => (
              <div
                key={b.id}
                className="px-5 py-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-extrabold text-[#000F7F]">{b.name}</p>
                  <p className="text-slate-600 mt-0.5">
                    {b.address} · {b.hours}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleToggleBranchActive(b)}
                  className={`px-3 py-1.5 rounded-lg border font-bold ${
                    b.active
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-slate-200 bg-slate-100 text-slate-500'
                  }`}
                >
                  {b.active ? 'Đang hoạt động' : 'Tạm đóng'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 3: IMMUTABLE AUDIT LOGS */}
      {subTab === 'audit' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
            {(
              [
                ['all', 'Tất cả'],
                ['order_request', 'Yêu cầu đặt bánh'],
                ['event_request', 'Cake Events'],
                ['inventory', 'Tồn kho'],
                ['product', 'Sản phẩm'],
                ['collection', 'Bộ sưu tập'],
                ['site_content', 'Nội dung web'],
                ['staff', 'Phân quyền'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setAuditEntityFilter(key)}
                className={`px-3 py-1.5 rounded-lg border ${
                  auditEntityFilter === key
                    ? 'bg-[#FFE6EC] text-[#000F7F] border-[#F0547A]/40 font-bold'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAF8F5] border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3">Thời gian</th>
                    <th className="px-4 py-3">Nhân sự</th>
                    <th className="px-4 py-3">Phân hệ</th>
                    <th className="px-4 py-3">Mô tả thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAuditLogs.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-10 text-center text-slate-500">
                        Chưa có bản ghi nhật ký phù hợp.
                      </td>
                    </tr>
                  ) : (
                    filteredAuditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="px-4 py-3 text-slate-500 tabular-nums whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString('vi-VN')}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <p className="font-bold text-[#000F7F]">{log.actorName}</p>
                          <p className="text-[11px] text-slate-400">
                            {STAFF_ROLE_LABELS[log.actorRole]}
                          </p>
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-slate-600">
                          {log.entityType}
                        </td>
                        <td className="px-4 py-3 text-slate-700 leading-relaxed">{log.summary}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
