import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  Cake,
  CalendarHeart,
  ClipboardList,
  Database,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Newspaper,
  Package,
  Settings2,
  Shield,
  Tag,
  X,
} from 'lucide-react';
import { auth, googleProvider, normalizeStaffUsername, staffUsernameToEmail } from '../firebase';
import { useApp } from '../context/AppContext';
import {
  AuditLogRecord,
  InventoryAdjustmentLog,
  ProductMasterRecord,
  SiteContentDocument,
  STAFF_ROLE_LABELS,
  StaffAccount,
  StaffInvite,
} from '../types/admin';
import { OrderRequest } from '../types/cake';
import {
  resolveOrClaimStaffAccount,
  seedInitialDatabaseIfEmpty,
  subscribeRolePermissions,
  subscribeStaffOperationalData,
} from '../services/firestoreSync';
import {
  hasPermission,
  normalizeRolePermissions,
  PermissionKey,
  RolePermissionsDocument,
} from '../config/permissions';
import { AdminLoginGate } from '../components/admin/AdminLoginGate';
import { AdminDashboardView, AdminTabKey } from '../components/admin/AdminDashboardView';
import { AdminOrdersView } from '../components/admin/AdminOrdersView';
import { AdminInventoryView } from '../components/admin/AdminInventoryView';
import { AdminProductsView } from '../components/admin/AdminProductsView';
import { AdminTagsView } from '../components/admin/AdminTagsView';
import { AdminCollectionsView } from '../components/admin/AdminCollectionsView';
import { AdminConfigAccessoriesView } from '../components/admin/AdminConfigAccessoriesView';
import { AdminContentView } from '../components/admin/AdminContentView';
import { AdminBlogView } from '../components/admin/AdminBlogView';
import { AdminMediaView } from '../components/admin/AdminMediaView';
import { AdminUsersBranchesView } from '../components/admin/AdminUsersBranchesView';

interface NavItem {
  key: AdminTabKey;
  label: string;
  group: 'operations' | 'catalog' | 'system';
  icon: React.ComponentType<{ className?: string }>;
  /** Shown when the role has any of these permissions. */
  anyOf: PermissionKey[];
}

const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard', label: 'Dashboard', group: 'operations', icon: LayoutDashboard, anyOf: ['viewDashboard'] },
  { key: 'orders', label: 'Yêu cầu đặt bánh', group: 'operations', icon: ClipboardList, anyOf: ['viewOrders'] },
  { key: 'events', label: 'Cake Events', group: 'operations', icon: CalendarHeart, anyOf: ['viewOrders'] },
  { key: 'inventory', label: 'Tồn kho chi nhánh', group: 'operations', icon: Package,
    anyOf: ['updateInventory', 'createDailyCakes', 'approveDailyCakes', 'deleteInventory'] },
  { key: 'products', label: 'Sản phẩm (Master)', group: 'catalog', icon: Cake, anyOf: ['manageProducts'] },
  { key: 'tags', label: 'Product Tags', group: 'catalog', icon: Tag, anyOf: ['manageTags'] },
  { key: 'collections', label: 'Bộ sưu tập', group: 'catalog', icon: Layers, anyOf: ['manageCollections'] },
  { key: 'config', label: 'Cấu hình & Phụ kiện', group: 'catalog', icon: Settings2, anyOf: ['manageConfig'] },
  { key: 'content', label: 'Nội dung Website', group: 'system', icon: FileText, anyOf: ['manageContent'] },
  { key: 'blog', label: 'Tin tức & Blog SEO', group: 'system', icon: Newspaper, anyOf: ['manageContent'] },
  { key: 'media', label: 'Media Library', group: 'system', icon: ImageIcon, anyOf: ['manageMedia'] },
  { key: 'users', label: 'Phân quyền & Audit', group: 'system', icon: Shield, anyOf: ['viewAllAuditLogs'] },
];

export function AdminPage() {
  const {
    search,
    navigate,
    showToast,
    branches,
    publishedProducts,
    tagConfig,
    branchInventory,
    collections,
    accessories,
    pricingConfig,
    siteContent,
    mediaAssets,
  } = useApp();

  // Parse optional ?tab=&code= deep links
  const initialParams = useMemo(() => {
    const params = new URLSearchParams(search);
    const tab = (params.get('tab') as AdminTabKey | null) || 'dashboard';
    const code = params.get('code') || undefined;
    return { tab, code };
  }, [search]);

  const [authLoading, setAuthLoading] = useState(true);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [account, setAccount] = useState<StaffAccount | null>(null);
  const [rolePermissions, setRolePermissions] = useState<RolePermissionsDocument | null>(null);
  // Signed-in account plus what its role may do (null until permissions have loaded)
  const staff = useMemo<StaffAccount | null>(() => {
    if (!account || !rolePermissions) return null;
    return account.role === 'central_admin'
      ? account
      : { ...account, permissions: rolePermissions[account.role] };
  }, [account, rolePermissions]);
  const [authStatus, setAuthStatus] = useState<'signed_out' | 'authorized' | 'unauthorized' | 'inactive'>('signed_out');
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  // Branch picked on the login screen ('all' = whole system, Central Admin only)
  const [sessionBranchId, setSessionBranchId] = useState<string | null>(null);
  const pendingBranchRef = useRef<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTabKey>(initialParams.tab);
  const [selectedOrderCode, setSelectedOrderCode] = useState<string | undefined>(initialParams.code);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Staff-scoped real-time Firestore streams
  const [allProducts, setAllProducts] = useState<ProductMasterRecord[]>(publishedProducts);
  const [orderRequests, setOrderRequests] = useState<OrderRequest[]>([]);
  const [inventoryLogs, setInventoryLogs] = useState<InventoryAdjustmentLog[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [staffAccounts, setStaffAccounts] = useState<StaffAccount[]>([]);
  const [staffInvites, setStaffInvites] = useState<StaffInvite[]>([]);
  const [siteContentDraft, setSiteContentDraft] = useState<SiteContentDocument>(siteContent);

  // Sync Firebase Auth & resolve Staff RBAC account
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setAccount(null);
        setAuthStatus('signed_out');
        setAuthLoading(false);
        return;
      }
      setAuthLoading(true);
      const res = await resolveOrClaimStaffAccount(user);

      if (res.status === 'authorized' && res.account) {
        const branchStorageKey = `cc_admin_branch:${user.uid}`;
        const account = res.account;
        const isCentral = account.role === 'central_admin';
        let branchId = pendingBranchRef.current ?? localStorage.getItem(branchStorageKey);
        pendingBranchRef.current = null;
        if (!branchId && !isCentral && account.branchIds.length === 1) {
          branchId = account.branchIds[0];
        }
        if (!branchId && isCentral) branchId = 'all';

        const allowed =
          !!branchId && (isCentral || (branchId !== 'all' && account.branchIds.includes(branchId)));
        if (!allowed) {
          localStorage.removeItem(branchStorageKey);
          setAuthError(
            branchId
              ? branchId === 'all'
                ? 'Chỉ Central Admin mới được vào "Toàn hệ thống". Vui lòng chọn chi nhánh làm việc của bạn.'
                : 'Tài khoản này không được phân quyền cho chi nhánh đã chọn. Vui lòng chọn đúng chi nhánh làm việc.'
              : 'Vui lòng chọn chi nhánh làm việc và đăng nhập lại.'
          );
          await signOut(auth);
          return;
        }

        localStorage.setItem(branchStorageKey, branchId as string);
        setSessionBranchId(branchId);
        // Branch staff only see the branch they signed into for this session.
        setAccount(isCentral ? account : { ...account, branchIds: [branchId as string] });
      } else {
        setAccount(res.account);
      }
      setAuthStatus(res.status);
      setAuthLoading(false);

      // Automatically seed initial Firestore data if Central Admin signs into a fresh database
      if (res.status === 'authorized' && res.account?.role === 'central_admin') {
        try {
          const seeded = await seedInitialDatabaseIfEmpty(res.account);
          if (seeded.seededCollections.length > 0) {
            showToast(
              `Đã khởi tạo tự động dữ liệu Cake Crush trên Firestore (${seeded.seededCollections.length} bảng dữ liệu).`,
              'success'
            );
          }
        } catch (err) {
          console.warn('Auto seed skipped:', err);
        }
      }
    });
    return () => unsub();
  }, [showToast]);

  // Live role permissions: edits by Central Admin reach signed-in staff right away
  const accountUid = account?.uid;
  useEffect(() => {
    if (!accountUid || authStatus !== 'authorized') return;
    const unsub = subscribeRolePermissions(setRolePermissions);
    return () => {
      unsub();
      setRolePermissions(null);
    };
  }, [accountUid, authStatus]);

  // Subscribe to RBAC-scoped Firestore operational collections once staff is authorized
  useEffect(() => {
    if (!staff || authStatus !== 'authorized') return;
    const unsub = subscribeStaffOperationalData(staff, {
      onAllProducts: (rows) => {
        if (rows.length > 0) setAllProducts(rows);
      },
      onOrderRequests: (rows) => setOrderRequests(rows),
      onInventoryLogs: (rows) => setInventoryLogs(rows),
      onAuditLogs: (rows) => setAuditLogs(rows),
      onStaffAccounts: (rows) => setStaffAccounts(rows),
      onStaffInvites: (rows) => setStaffInvites(rows),
      onSiteContentDraft: (draft) => setSiteContentDraft(draft),
    });
    return () => unsub();
  }, [staff, authStatus]);

  // Only show tabs the role has permission for
  const visibleNavItems = useMemo(
    () =>
      staff ? NAV_ITEMS.filter((item) => item.anyOf.some((key) => hasPermission(staff, key))) : [],
    [staff]
  );

  useEffect(() => {
    if (!staff) return;
    const allowed = visibleNavItems.some((item) => item.key === activeTab);
    if (!allowed && visibleNavItems[0]) {
      setActiveTab(visibleNavItems[0].key);
    }
  }, [staff, visibleNavItems, activeTab]);

  const handleSignIn = async (input: { username: string; password: string; branchId: string }) => {
    setSigningIn(true);
    setAuthError(null);
    pendingBranchRef.current = input.branchId;
    try {
      await signInWithEmailAndPassword(
        auth,
        staffUsernameToEmail(normalizeStaffUsername(input.username)),
        input.password
      );
    } catch (err) {
      pendingBranchRef.current = null;
      const code = (err as { code?: string })?.code || '';
      setAuthError(
        code === 'auth/invalid-credential' ||
          code === 'auth/wrong-password' ||
          code === 'auth/user-not-found' ||
          code === 'auth/invalid-email'
          ? 'Sai tên đăng nhập hoặc mật khẩu.'
          : code === 'auth/too-many-requests'
            ? 'Đăng nhập sai quá nhiều lần. Vui lòng thử lại sau ít phút.'
            : code === 'auth/operation-not-allowed'
              ? 'Hệ thống chưa bật đăng nhập bằng mật khẩu (Firebase Authentication › Email/Password).'
              : 'Không thể đăng nhập. Vui lòng kiểm tra kết nối và thử lại.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignInGoogle = async (branchId: string) => {
    setSigningIn(true);
    setAuthError(null);
    pendingBranchRef.current = branchId;
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      pendingBranchRef.current = null;
      const code = (err as { code?: string })?.code || '';
      setAuthError(
        code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request'
          ? 'Bạn đã đóng cửa sổ đăng nhập Google.'
          : code === 'auth/unauthorized-domain'
            ? 'Tên miền này chưa được thêm vào Authorized domains trong Firebase Authentication.'
            : 'Không thể đăng nhập Google. Vui lòng thử lại.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    if (firebaseUser) localStorage.removeItem(`cc_admin_branch:${firebaseUser.uid}`);
    setSessionBranchId(null);
    await signOut(auth);
    showToast('Đã đăng xuất khỏi Cake Crush Admin.');
  };

  const sessionBranchLabel =
    sessionBranchId === 'all'
      ? 'Toàn hệ thống'
      : branches.find((b) => b.id === sessionBranchId)?.shortName || sessionBranchId || '';

  const handleManualSeed = async () => {
    if (!staff || staff.role !== 'central_admin') return;
    setSeeding(true);
    try {
      const res = await seedInitialDatabaseIfEmpty(staff);
      if (res.seededCollections.length > 0) {
        showToast(`Đã đồng bộ khởi tạo: ${res.seededCollections.join(', ')}.`, 'success');
      } else {
        showToast('Dữ liệu hệ thống trên Firestore đã đầy đủ.', 'info');
      }
    } catch {
      showToast('Không thể khởi tạo dữ liệu.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleNavigateTab = (tab: AdminTabKey, extra?: { code?: string }) => {
    setActiveTab(tab);
    setSelectedOrderCode(extra?.code);
    setMobileMenuOpen(false);
  };

  if (authLoading || authStatus !== 'authorized' || !staff) {
    return (
      <AdminLoginGate
        loading={authLoading || (authStatus === 'authorized' && !!account)}
        userEmail={firebaseUser?.email}
        status={authStatus === 'authorized' ? 'signed_out' : authStatus}
        signingIn={signingIn}
        errorMessage={authError}
        branches={branches}
        onSignIn={handleSignIn}
        onSignInGoogle={handleSignInGoogle}
        onSignOut={handleSignOut}
        onBackToSite={() => navigate('/')}
      />
    );
  }

  const canOpenTab = (tab: AdminTabKey) => visibleNavItems.some((item) => item.key === tab);

  const pendingOrdersBadge = orderRequests.filter(
    (r) => r.requestType !== 'event_consultation' && r.reviewStatus === 'awaiting_sales_review'
  ).length;
  const pendingEventsBadge = orderRequests.filter(
    (r) => r.requestType === 'event_consultation' && r.reviewStatus === 'awaiting_sales_review'
  ).length;

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Brand Lockup */}
      <div className="px-5 py-4 border-b border-slate-200/80 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#000F7F] text-white font-display font-extrabold text-xs flex items-center justify-center">
            CC
          </div>
          <div>
            <p className="text-sm font-extrabold text-[#000F7F] leading-none">Cake Crush</p>
            <p className="text-[10px] font-semibold text-[#F0547A] mt-0.5">Admin Portal v1.0</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {(
          [
            ['operations', 'Vận hành hằng ngày'],
            ['catalog', 'Danh mục & Cấu hình'],
            ['system', 'Website & Hệ thống'],
          ] as const
        ).map(([groupKey, groupTitle]) => {
          const items = visibleNavItems.filter((item) => item.group === groupKey);
          if (items.length === 0) return null;
          return (
            <div key={groupKey} className="space-y-1">
              <p className="px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 mb-1.5">
                {groupTitle}
              </p>
              {items.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.key;
                const badge =
                  item.key === 'orders'
                    ? pendingOrdersBadge
                    : item.key === 'events'
                      ? pendingEventsBadge
                      : 0;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleNavigateTab(item.key)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-colors ${
                      active
                        ? 'bg-[#000F7F] text-white'
                        : 'text-slate-700 hover:bg-[#FFE6EC]/55 hover:text-[#000F7F]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 truncate">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? 'text-[#FFE6EC]' : 'text-slate-400'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {badge > 0 && (
                      <span
                        className={`font-mono text-[10px] font-extrabold px-1.5 py-0.5 rounded tabular-nums ${
                          active ? 'bg-[#F0547A] text-white' : 'bg-[#FFE6EC] text-[#000F7F]'
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Account Footer */}
      <div className="p-3.5 border-t border-slate-200/80 space-y-2.5 bg-[#FAF8F5]">
        <div className="px-2">
          <p className="text-xs font-extrabold text-[#000F7F] truncate">{staff.displayName}</p>
          <p className="text-[11px] font-semibold text-[#F0547A]">
            {STAFF_ROLE_LABELS[staff.role]}
          </p>
          <p className="text-[10px] text-slate-500 truncate mt-0.5">{staff.email}</p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-[#000F7F] hover:border-[#000F7F]"
          >
            <ExternalLink className="w-3 h-3" />
            <span>Website</span>
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-600 hover:text-red-600 hover:border-red-200"
            title="Đăng xuất"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FAF8F5]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-white border-r border-slate-200/90 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 lg:hidden flex"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="w-64 bg-white h-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Operational Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200/90 px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Mở menu quản trị"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-xs font-bold text-slate-400 hidden sm:inline">
              Cake Crush Admin
            </span>
            <span className="text-slate-300 hidden sm:inline">/</span>
            <span className="text-xs font-extrabold text-[#000F7F] truncate">
              {visibleNavItems.find((i) => i.key === activeTab)?.label || ''}
            </span>
          </div>

          <div className="flex items-center gap-2.5 text-xs">
            <span className="hidden md:inline-block text-slate-500">
              Quyền:{' '}
              <strong className="text-[#000F7F]">{STAFF_ROLE_LABELS[staff.role]}</strong>
              {sessionBranchLabel && (
                <span className="text-slate-400"> · {sessionBranchLabel}</span>
              )}
            </span>

            {staff.role === 'central_admin' && (
              <button
                type="button"
                disabled={seeding}
                onClick={handleManualSeed}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-[#FAF8F5] text-[11px] font-bold text-[#000F7F] hover:border-[#000F7F] disabled:opacity-50"
                title="Kiểm tra & khởi tạo các bảng dữ liệu còn trống trên Firestore"
              >
                <Database className="w-3.5 h-3.5 text-[#F0547A]" />
                <span className="hidden sm:inline">
                  {seeding ? 'Đang đồng bộ...' : 'Đồng bộ dữ liệu gốc'}
                </span>
              </button>
            )}
          </div>
        </header>

        {/* Active Module Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {visibleNavItems.length === 0 && (
            <p className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-600">
              Vai trò của bạn chưa được cấp quyền nào. Liên hệ Central Admin để mở quyền.
            </p>
          )}

          {activeTab === 'dashboard' && canOpenTab('dashboard') && (
            <AdminDashboardView
              staff={staff}
              branches={branches}
              orders={orderRequests}
              inventory={branchInventory}
              products={allProducts}
              tagConfig={tagConfig}
              collections={collections}
              onNavigateTab={handleNavigateTab}
            />
          )}

          {activeTab === 'orders' && canOpenTab('orders') && (
            <AdminOrdersView
              mode="orders"
              staff={staff}
              branches={branches}
              orders={orderRequests}
              initialSelectedCode={selectedOrderCode}
              onToast={showToast}
            />
          )}

          {activeTab === 'events' && canOpenTab('events') && (
            <AdminOrdersView
              mode="events"
              staff={staff}
              branches={branches}
              orders={orderRequests}
              initialSelectedCode={selectedOrderCode}
              onToast={showToast}
            />
          )}

          {activeTab === 'inventory' && canOpenTab('inventory') && (
            <AdminInventoryView
              staff={staff}
              branches={branches}
              inventory={branchInventory}
              inventoryLogs={inventoryLogs}
              products={allProducts}
              tagConfig={tagConfig}
              mediaAssets={mediaAssets}
              onToast={showToast}
            />
          )}

          {activeTab === 'products' && canOpenTab('products') && (
            <AdminProductsView
              staff={staff}
              products={allProducts}
              tagConfig={tagConfig}
              mediaAssets={mediaAssets}
              onToast={showToast}
            />
          )}

          {activeTab === 'tags' && canOpenTab('tags') && (
            <AdminTagsView
              staff={staff}
              tagConfig={tagConfig}
              onToast={showToast}
            />
          )}

          {activeTab === 'collections' && canOpenTab('collections') && (
            <AdminCollectionsView
              staff={staff}
              collections={collections}
              products={allProducts}
              onToast={showToast}
            />
          )}

          {activeTab === 'config' && canOpenTab('config') && (
            <AdminConfigAccessoriesView
              staff={staff}
              accessories={accessories}
              pricingConfig={pricingConfig}
              onToast={showToast}
            />
          )}

          {activeTab === 'content' && canOpenTab('content') && (
            <AdminContentView
              staff={staff}
              publishedContent={siteContent}
              draftContent={siteContentDraft}
              onToast={showToast}
            />
          )}

          {activeTab === 'blog' && canOpenTab('blog') && (
            <AdminBlogView staff={staff} onToast={showToast} />
          )}

          {activeTab === 'media' && canOpenTab('media') && (
            <AdminMediaView
              staff={staff}
              mediaAssets={mediaAssets}
              onToast={showToast}
            />
          )}

          {activeTab === 'users' && canOpenTab('users') && (
            <AdminUsersBranchesView
              staff={staff}
              staffAccounts={staffAccounts}
              staffInvites={staffInvites}
              branches={branches}
              auditLogs={auditLogs}
              rolePermissions={rolePermissions ?? normalizeRolePermissions()}
              onToast={showToast}
            />
          )}
        </main>
      </div>
    </div>
  );
}
