import React, { useState } from 'react';
import { ArrowLeft, Lock, LogIn, LogOut, ShieldAlert, ShieldCheck } from 'lucide-react';
import { staffEmailToUsername } from '../../firebase';
import { BranchRecord } from '../../types/admin';

const LAST_BRANCH_KEY = 'cc_admin_last_branch';

interface AdminLoginGateProps {
  loading: boolean;
  userEmail?: string | null;
  status: 'signed_out' | 'unauthorized' | 'inactive';
  signingIn: boolean;
  errorMessage?: string | null;
  branches: BranchRecord[];
  onSignIn: (input: { username: string; password: string; branchId: string }) => void;
  onSignOut: () => void;
  onBackToSite: () => void;
}

export function AdminLoginGate({
  loading,
  userEmail,
  status,
  signingIn,
  errorMessage,
  branches,
  onSignIn,
  onSignOut,
  onBackToSite,
}: AdminLoginGateProps) {
  const [branchId, setBranchId] = useState(() => localStorage.getItem(LAST_BRANCH_KEY) || '');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const activeBranches = branches
    .filter((b) => b.active)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchId) {
      setFormError('Vui lòng chọn chi nhánh làm việc.');
      return;
    }
    if (!username.trim() || !password) {
      setFormError('Vui lòng nhập tên đăng nhập và mật khẩu.');
      return;
    }
    setFormError(null);
    localStorage.setItem(LAST_BRANCH_KEY, branchId);
    onSignIn({ username, password, branchId });
  };

  const shownError = formError || errorMessage;
  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-[#000F7F] focus:outline-none focus:border-[#000F7F] focus:ring-2 focus:ring-[#000F7F]/10';

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col justify-between p-4 sm:p-8">
      <div className="max-w-7xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#000F7F] text-white font-display font-extrabold text-sm flex items-center justify-center">
            CC
          </div>
          <div>
            <p className="text-sm font-extrabold text-[#000F7F] leading-none">
              Cake Crush Admin
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Internal Operations Portal v1.0</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onBackToSite}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#000F7F]/15 bg-white text-xs font-semibold text-[#000F7F] hover:border-[#000F7F]/40 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Về Website khách</span>
        </button>
      </div>

      <div className="my-auto py-10 flex items-center justify-center">
        <div className="w-full max-w-md bg-white border border-[#000F7F]/12 rounded-2xl shadow-sm overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-[#000F7F] via-[#F0547A] to-[#000F7F]" />
          <div className="p-7 sm:p-8 space-y-6">
            {loading ? (
              <div className="py-8 text-center space-y-3">
                <div className="w-10 h-10 rounded-xl bg-[#FFE6EC] text-[#F0547A] flex items-center justify-center mx-auto animate-pulse">
                  <Lock className="w-5 h-5" />
                </div>
                <p className="text-sm font-semibold text-[#000F7F]">
                  Đang kiểm tra phiên đăng nhập và phân quyền...
                </p>
              </div>
            ) : status === 'signed_out' ? (
              <>
                <div className="space-y-2">
                  <div className="w-11 h-11 rounded-xl bg-[#FFE6EC] text-[#000F7F] flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <h1 className="text-xl font-extrabold text-[#000F7F] tracking-tight">
                    Đăng nhập Cake Crush Admin
                  </h1>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Hệ thống quản trị nội bộ cho Central Admin, Branch Manager và Branch Staff. Chọn chi nhánh làm việc rồi đăng nhập bằng tài khoản được cấp.
                  </p>
                </div>

                {shownError && (
                  <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-800">
                    {shownError}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3.5">
                  <div>
                    <label htmlFor="admin-branch" className="block text-xs font-bold text-slate-600 mb-1.5">
                      Chi nhánh làm việc
                    </label>
                    <select
                      id="admin-branch"
                      value={branchId}
                      onChange={(e) => setBranchId(e.target.value)}
                      className={`${inputClass} font-semibold`}
                    >
                      <option value="" disabled>
                        — Chọn chi nhánh —
                      </option>
                      {activeBranches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.shortName}
                          {b.district ? ` · ${b.district}` : ''}
                        </option>
                      ))}
                      <option value="all">Toàn hệ thống (Central Admin)</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="admin-username" className="block text-xs font-bold text-slate-600 mb-1.5">
                      Tên đăng nhập
                    </label>
                    <input
                      id="admin-username"
                      type="text"
                      autoComplete="username"
                      autoCapitalize="none"
                      spellCheck={false}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="VD: admin"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="admin-password" className="block text-xs font-bold text-slate-600 mb-1.5">
                      Mật khẩu
                    </label>
                    <input
                      id="admin-password"
                      type="password"
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={inputClass}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={signingIn}
                    className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-xl bg-[#000F7F] text-white text-sm font-bold hover:bg-[#F0547A] disabled:opacity-60 transition-colors"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{signingIn ? 'Đang đăng nhập...' : 'Đăng nhập'}</span>
                  </button>
                </form>

                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Quên mật khẩu hoặc chưa có tài khoản? Liên hệ Central Admin để được cấp lại.
                </p>
              </>
            ) : (
              <>
                <div className="space-y-2">
                  <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                  <h1 className="text-xl font-extrabold text-[#000F7F]">
                    {status === 'inactive'
                      ? 'Tài khoản tạm khoá quyền truy cập'
                      : 'Chưa được cấp quyền nhân sự'}
                  </h1>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Tài khoản <span className="font-mono font-semibold text-[#000F7F]">{staffEmailToUsername(userEmail || '')}</span>{' '}
                    {status === 'inactive'
                      ? 'hiện đang ở trạng thái tạm ngưng hoạt động.'
                      : 'chưa có trong danh sách tài khoản hoặc lời mời nhân sự Cake Crush.'}
                  </p>
                </div>

                <div className="rounded-xl bg-[#FAF8F5] border border-slate-200 p-3.5 text-xs text-slate-600 leading-relaxed">
                  Vui lòng liên hệ <span className="font-semibold text-[#000F7F]">Central Admin</span> để kiểm tra tài khoản trong mục <span className="font-semibold">Tài khoản & Phân quyền</span> và gán chi nhánh làm việc.
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Đổi tài khoản</span>
                  </button>
                  <button
                    type="button"
                    onClick={onBackToSite}
                    className="flex-1 px-4 py-3 rounded-xl bg-[#000F7F] text-white text-sm font-bold hover:bg-[#F0547A] transition-colors"
                  >
                    Về Website
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <p className="text-center text-[11px] text-slate-400">
        Cake Crush Internal Operations · Bảo vệ bởi Firebase Auth & Firestore RBAC
      </p>
    </div>
  );
}
