import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Clock,
  Edit3,
  History,
  Minus,
  PackagePlus,
  Plus,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Store,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import {
  BranchInventoryItem,
  BranchRecord,
  InventoryAdjustmentLog,
  InventoryApprovalStatus,
  MediaAssetRecord,
  ProductMasterRecord,
  ProductTagValues,
  StaffAccount,
  TagConfigDocument,
} from '../../types/admin';
import { CATEGORIES } from '../../data/catalog';
import { CategoryId } from '../../types/cake';
import { READY_CAKES } from '../../data/readyCakes';
import { hasPermission } from '../../config/permissions';
import {
  deleteBranchInventoryItem,
  reviewDailyBranchCake,
  saveMediaAsset,
  slugifyId,
  upsertBranchInventoryItem,
  validateDailyBranchCake,
} from '../../services/firestoreSync';
import {
  formatVnd,
  getMasterSizePriceVnd,
  getProductStartingQuote,
  getVariantSizes,
} from '../../services/pricingAdapter';
import {
  CakeCrushImageStudioModal,
  StudioConfirmedResult,
} from './CakeCrushImageStudioModal';

interface AdminInventoryViewProps {
  staff: StaffAccount;
  branches: BranchRecord[];
  inventory: BranchInventoryItem[];
  inventoryLogs: InventoryAdjustmentLog[];
  products: ProductMasterRecord[];
  tagConfig: TagConfigDocument;
  mediaAssets: MediaAssetRecord[];
  onToast: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

interface BranchDisplayRow {
  rowKey: string;
  productId: string;
  masterProductId?: string;
  sourceType: 'master' | 'daily_custom';
  approvalStatus: InventoryApprovalStatus;
  name: string;
  defaultImage: string;
  displayImage: string;
  hasBranchImage: boolean;
  variantLabel: string;
  sizeLabel: string;
  flavorLabel: string;
  priceVnd: number;
  categoryLabel: string;
  branchNote?: string;
  inv: BranchInventoryItem | null;
  onHand: number;
  reserved: number;
  available: number;
  isActive: boolean;
  syncStatus: 'confirmed' | 'unconfirmed';
}

const APPROVAL_BADGE: Record<InventoryApprovalStatus, { label: string; cls: string }> = {
  approved: { label: 'Đã duyệt', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  pending_approval: { label: 'Chờ duyệt công khai', cls: 'bg-amber-50 text-amber-800 border-amber-300' },
  draft: { label: 'Bản nháp', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
  rejected: { label: 'Cần chỉnh sửa', cls: 'bg-red-50 text-red-700 border-red-200' },
};

const QUICK_SIZE_PRESETS = ['9cm (Bento)', '12cm', '14cm', '16cm', '18cm', '20cm', 'Set 4 ly', 'Hộp thiếc'];

function createEmptyTags(): ProductTagValues {
  return {
    flavors: [],
    sweetness: undefined,
    textures: [],
    format: undefined,
    servingRange: undefined,
    occasions: [],
    tasteProfiles: [],
  };
}

export function AdminInventoryView({
  staff,
  branches,
  inventory,
  inventoryLogs,
  products,
  tagConfig,
  onToast,
}: AdminInventoryViewProps) {
  const canStock = hasPermission(staff, 'updateInventory');
  const canDaily = hasPermission(staff, 'createDailyCakes');
  const canApprove = hasPermission(staff, 'approveDailyCakes');
  const canDelete = hasPermission(staff, 'deleteInventory');
  // Daily cakes not yet approved belong to the daily-cake permission, everything else to stock.
  const canEditRow = (row: BranchDisplayRow) =>
    row.sourceType === 'daily_custom' && row.approvalStatus !== 'approved' ? canDaily : canStock;

  const allowedBranches = useMemo(
    () =>
      staff.role === 'central_admin'
        ? branches
        : branches.filter((b) => staff.branchIds.includes(b.id)),
    [branches, staff]
  );

  const [selectedBranchId, setSelectedBranchId] = useState<string>(
    () => allowedBranches[0]?.id || ''
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'in_stock' | 'low' | 'out' | 'unconfirmed' | 'pending_approval' | 'daily'
  >('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  // Add Ready Cake Drawer (Mode A: From Master | Mode B: New Daily Cake)
  const [addDrawerOpen, setAddDrawerOpen] = useState(false);
  const [addMode, setAddMode] = useState<'master' | 'daily'>('master');
  const [savingForm, setSavingForm] = useState(false);

  // Mode A: Add from Product Master state
  const [masterSearch, setMasterSearch] = useState('');
  const [masterCategoryFilter, setMasterCategoryFilter] = useState<string>('all');
  const [selectedMaster, setSelectedMaster] = useState<ProductMasterRecord | null>(null);
  const [masterVariantId, setMasterVariantId] = useState<string>('');
  const [masterSize, setMasterSize] = useState<string>('');
  const [masterFlavor, setMasterFlavor] = useState<string>('');
  const [masterQty, setMasterQty] = useState<number>(2);
  const [masterNote, setMasterNote] = useState<string>('');
  const [masterBranchPhoto, setMasterBranchPhoto] = useState<string>('');

  // Mode B: Create New Daily Cake state
  const [dailyName, setDailyName] = useState('');
  const [dailyCategoryId, setDailyCategoryId] = useState<CategoryId>('FRESH_CREAM');
  const [dailyShortDesc, setDailyShortDesc] = useState('');
  const [dailyPhoto, setDailyPhoto] = useState('');
  const [dailySize, setDailySize] = useState('16cm');
  const [dailyFlavor, setDailyFlavor] = useState('Vani sữa tươi');
  const [dailyPriceVnd, setDailyPriceVnd] = useState<number>(280000);
  const [dailyQty, setDailyQty] = useState<number>(2);
  const [dailyAllowWriting, setDailyAllowWriting] = useState(true);
  const [dailyNote, setDailyNote] = useState('');
  const [dailyTags, setDailyTags] = useState<ProductTagValues>(createEmptyTags);
  const [dailyErrors, setDailyErrors] = useState<string[]>([]);

  // Edit Existing Inventory Item Drawer
  const [editingRow, setEditingRow] = useState<BranchDisplayRow | null>(null);
  const [editOnHand, setEditOnHand] = useState(0);
  const [editReserved, setEditReserved] = useState(0);
  const [editIsActive, setEditIsActive] = useState(true);
  const [editSyncStatus, setEditSyncStatus] = useState<'confirmed' | 'unconfirmed'>('confirmed');
  const [editBranchImage, setEditBranchImage] = useState<string>('');
  const [editBranchNote, setEditBranchNote] = useState<string>('');
  const [editVariantLabel, setEditVariantLabel] = useState<string>('');
  const [editSize, setEditSize] = useState<string>('');
  const [editFlavor, setEditFlavor] = useState<string>('');
  const [editReason, setEditReason] = useState<string>('');
  // Extra editable fields when editing a daily_custom cake
  const [editDailyName, setEditDailyName] = useState('');
  const [editDailyCategoryId, setEditDailyCategoryId] = useState<CategoryId>('FRESH_CREAM');
  const [editDailyShortDesc, setEditDailyShortDesc] = useState('');
  const [editDailyPriceVnd, setEditDailyPriceVnd] = useState(280000);
  const [editDailyTags, setEditDailyTags] = useState<ProductTagValues>(createEmptyTags);
  const [rejectReasonInput, setRejectReasonInput] = useState('');

  // Shared Cake Crush Image Studio modal state
  const [studioOpen, setStudioOpen] = useState(false);
  const [studioTarget, setStudioTarget] = useState<'add_master' | 'add_daily' | 'edit_item'>('edit_item');
  const [studioInitialUrl, setStudioInitialUrl] = useState<string | null>(null);
  const [studioInitialFile, setStudioInitialFile] = useState<File | null>(null);

  const effectiveBranchId = useMemo(() => {
    if (allowedBranches.some((b) => b.id === selectedBranchId)) return selectedBranchId;
    return allowedBranches[0]?.id || '';
  }, [allowedBranches, selectedBranchId]);

  const effectiveBranch = useMemo(
    () => allowedBranches.find((b) => b.id === effectiveBranchId) || null,
    [allowedBranches, effectiveBranchId]
  );

  const catNameMap = useMemo(() => new Map(CATEGORIES.map((c) => [c.id, c.name])), []);

  const productById = useMemo(() => {
    const map = new Map<string, ProductMasterRecord>();
    for (const p of products) map.set(p.id, p);
    return map;
  }, [products]);

  const readyCakeById = useMemo(() => {
    const map = new Map(READY_CAKES.map((r) => [r.id, r]));
    return map;
  }, []);

  // Build unified list of inventory rows for the selected branch
  const allBranchRows = useMemo<BranchDisplayRow[]>(() => {
    const branchInvRows = inventory.filter((item) => item.branchId === effectiveBranchId);
    const invByProductId = new Map<string, BranchInventoryItem>();
    for (const item of branchInvRows) {
      invByProductId.set(item.productId, item);
    }

    const result: BranchDisplayRow[] = [];
    const includedProductIds = new Set<string>();

    // 1. Existing branchInventory documents (including custom daily cakes & Master-added items)
    for (const inv of branchInvRows) {
      includedProductIds.add(inv.productId);
      const isDaily = inv.sourceType === 'daily_custom';
      const readyTpl = readyCakeById.get(inv.productId);
      const masterProd =
        (inv.masterProductId ? productById.get(inv.masterProductId) : undefined) ||
        productById.get(inv.productId);

      const defaultImage = isDaily
        ? inv.customImageUrl || '/assets/aistudio/image_d2b4ca1b.png'
        : readyTpl?.image || masterProd?.photos[0] || '/assets/aistudio/image_d2b4ca1b.png';
      const hasBranchImage = Boolean(inv.customImageUrl && inv.customImageUrl.trim());
      const displayImage = hasBranchImage ? inv.customImageUrl! : defaultImage;

      const name = isDaily
        ? inv.dailyCakeName || 'Mẫu bánh mới trong ngày'
        : readyTpl?.name || masterProd?.name || inv.productId;
      const variantLabel =
        inv.selectedVariantLabel || readyTpl?.variantLabel || masterProd?.variants[0]?.label || 'Ổ tròn';
      const sizeLabel = inv.selectedSize || readyTpl?.size || '16cm';
      const flavorLabel = inv.selectedFlavor || readyTpl?.flavor || masterProd?.flavors?.[0] || 'Vani sữa tươi';
      const priceVnd = isDaily
        ? inv.dailyEstimatedPriceVnd || 250000
        : inv.overridePriceVnd ??
          readyTpl?.priceVnd ??
          (masterProd
            ? getMasterSizePriceVnd(masterProd, {
                variantId: inv.selectedVariantId,
                variantLabel: inv.selectedVariantLabel,
                size: inv.selectedSize,
              })
            : null) ??
          (masterProd ? getProductStartingQuote(masterProd).fromPriceVnd || 250000 : 250000);
      const categoryLabel = isDaily
        ? catNameMap.get(inv.dailyCategoryId || 'FRESH_CREAM') || 'Bánh trong ngày'
        : readyTpl?.categoryLabel ||
          (masterProd ? catNameMap.get(masterProd.categoryId) || masterProd.categoryId : 'Bánh sẵn');

      const available = Math.max(0, inv.onHandQty - inv.reservedQty);

      result.push({
        rowKey: inv.id,
        productId: inv.productId,
        masterProductId: inv.masterProductId || masterProd?.id,
        sourceType: isDaily ? 'daily_custom' : 'master',
        approvalStatus: inv.approvalStatus || 'approved',
        name,
        defaultImage,
        displayImage,
        hasBranchImage,
        variantLabel,
        sizeLabel,
        flavorLabel,
        priceVnd,
        categoryLabel,
        branchNote: inv.branchNote,
        inv,
        onHand: inv.onHandQty,
        reserved: inv.reservedQty,
        available,
        isActive: inv.isActive,
        syncStatus: inv.syncStatus,
      });
    }

    // 2. Baseline READY_CAKES not yet created in this branch's inventory
    for (const r of READY_CAKES) {
      if (includedProductIds.has(r.id)) continue;
      includedProductIds.add(r.id);
      result.push({
        rowKey: `${r.id}__${effectiveBranchId}`,
        productId: r.id,
        sourceType: 'master',
        approvalStatus: 'approved',
        name: r.name,
        defaultImage: r.image,
        displayImage: r.image,
        hasBranchImage: false,
        variantLabel: r.variantLabel,
        sizeLabel: r.size,
        flavorLabel: r.flavor,
        priceVnd: r.priceVnd,
        categoryLabel: r.categoryLabel,
        inv: null,
        onHand: 0,
        reserved: 0,
        available: 0,
        isActive: false,
        syncStatus: 'unconfirmed',
      });
    }

    // Sort: pending_approval first, then daily/in-stock, then alphabetical
    return result.sort((a, b) => {
      const rank = (row: BranchDisplayRow) => {
        if (row.approvalStatus === 'pending_approval') return 0;
        if (row.approvalStatus === 'draft' || row.approvalStatus === 'rejected') return 1;
        if (row.isActive && row.available > 0) return 2;
        return 3;
      };
      const diff = rank(a) - rank(b);
      if (diff !== 0) return diff;
      return a.name.localeCompare(b.name, 'vi');
    });
  }, [inventory, effectiveBranchId, readyCakeById, productById, catNameMap]);

  const pendingApprovalCount = useMemo(
    () => allBranchRows.filter((r) => r.approvalStatus === 'pending_approval').length,
    [allBranchRows]
  );

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allBranchRows.filter((row) => {
      if (q) {
        const hay =
          `${row.name} ${row.categoryLabel} ${row.productId} ${row.flavorLabel} ${row.sizeLabel} ${row.branchNote || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (statusFilter === 'in_stock')
        return row.approvalStatus === 'approved' && row.isActive && row.syncStatus === 'confirmed' && row.available > 0;
      if (statusFilter === 'low')
        return row.approvalStatus === 'approved' && row.isActive && row.available > 0 && row.available <= 2;
      if (statusFilter === 'out')
        return row.approvalStatus === 'approved' && (!row.isActive || row.available === 0);
      if (statusFilter === 'unconfirmed') return row.syncStatus === 'unconfirmed';
      if (statusFilter === 'pending_approval')
        return row.approvalStatus === 'pending_approval' || row.approvalStatus === 'draft' || row.approvalStatus === 'rejected';
      if (statusFilter === 'daily') return row.sourceType === 'daily_custom';
      return true;
    });
  }, [allBranchRows, searchQuery, statusFilter]);

  const branchLogs = useMemo(
    () => inventoryLogs.filter((l) => l.branchId === effectiveBranchId),
    [inventoryLogs, effectiveBranchId]
  );

  const editingItemLogs = useMemo(() => {
    if (!editingRow) return [];
    const targetInvId = editingRow.inv?.id || `${editingRow.productId}__${effectiveBranchId}`;
    return inventoryLogs.filter((l) => l.inventoryId === targetInvId);
  }, [editingRow, inventoryLogs, effectiveBranchId]);

  // Master catalog search for Mode A
  const filteredMasterProducts = useMemo(() => {
    const q = masterSearch.trim().toLowerCase();
    return products
      .filter((p) => p.status !== 'hidden')
      .filter((p) => {
        if (masterCategoryFilter !== 'all' && p.categoryId !== masterCategoryFilter) return false;
        if (q) {
          const hay = `${p.name} ${p.code} ${p.slug} ${p.shortDescription}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [products, masterSearch, masterCategoryFilter]);

  // Selected Master variant sizes + computed price
  const selectedMasterVariant = useMemo(() => {
    if (!selectedMaster) return null;
    return (
      selectedMaster.variants.find((v) => v.id === masterVariantId) ||
      selectedMaster.variants[0] ||
      null
    );
  }, [selectedMaster, masterVariantId]);

  const selectedMasterSizes = useMemo(() => {
    if (!selectedMaster || !selectedMasterVariant) return [];
    return getVariantSizes(selectedMaster, selectedMasterVariant);
  }, [selectedMaster, selectedMasterVariant]);

  const selectedMasterSizeObj = useMemo(() => {
    return selectedMasterSizes.find((s) => s.size === masterSize) || selectedMasterSizes[0] || null;
  }, [selectedMasterSizes, masterSize]);

  // Check duplicate in current branch when adding from Master
  const duplicateMasterRow = useMemo(() => {
    if (!selectedMaster || !effectiveBranchId) return null;
    const sizeKey = selectedMasterSizeObj?.size || masterSize || '';
    const variantLabel = selectedMasterVariant?.label || '';
    return (
      allBranchRows.find(
        (r) =>
          r.inv !== null &&
          (r.masterProductId === selectedMaster.id || r.productId === selectedMaster.id) &&
          (r.inv.selectedVariantId === selectedMasterVariant?.id || r.variantLabel === variantLabel) &&
          (!sizeKey || r.sizeLabel === sizeKey || r.sizeLabel.includes(sizeKey))
      ) || null
    );
  }, [selectedMaster, selectedMasterVariant, selectedMasterSizeObj, masterSize, allBranchRows, effectiveBranchId]);

  const handleSelectMasterProduct = (prod: ProductMasterRecord) => {
    setSelectedMaster(prod);
    const defaultVar =
      prod.variants.find((v) => v.id === prod.defaultVariantId) || prod.variants[0] || null;
    setMasterVariantId(defaultVar?.id || '');
    const sizes = defaultVar ? getVariantSizes(prod, defaultVar) : [];
    setMasterSize(sizes[0]?.size || '16');
    setMasterFlavor(prod.flavors?.[0] || 'Vani sữa tươi');
    setMasterQty(2);
    setMasterNote('');
    setMasterBranchPhoto('');
  };

  const openAddDrawer = (mode: 'master' | 'daily' = 'master') => {
    setAddMode(mode);
    setSelectedMaster(null);
    setMasterSearch('');
    setMasterCategoryFilter('all');
    setMasterBranchPhoto('');
    setMasterNote('');
    setDailyName('');
    setDailyCategoryId('FRESH_CREAM');
    setDailyShortDesc('');
    setDailyPhoto('');
    setDailySize('16cm');
    setDailyFlavor('Vani sữa tươi');
    setDailyPriceVnd(280000);
    setDailyQty(2);
    setDailyAllowWriting(true);
    setDailyNote('');
    setDailyTags(createEmptyTags());
    setDailyErrors([]);
    setAddDrawerOpen(true);
  };

  const openEditDrawer = (row: BranchDisplayRow) => {
    setEditingRow(row);
    setEditOnHand(row.onHand);
    setEditReserved(row.reserved);
    setEditIsActive(row.isActive);
    setEditSyncStatus(row.syncStatus);
    setEditBranchImage(row.inv?.customImageUrl || '');
    setEditBranchNote(row.inv?.branchNote || '');
    setEditVariantLabel(row.variantLabel);
    setEditSize(row.sizeLabel);
    setEditFlavor(row.flavorLabel);
    setEditReason('');
    setRejectReasonInput(row.inv?.rejectionReason || '');
    if (row.sourceType === 'daily_custom') {
      setEditDailyName(row.inv?.dailyCakeName || row.name);
      setEditDailyCategoryId(row.inv?.dailyCategoryId || 'FRESH_CREAM');
      setEditDailyShortDesc(row.inv?.dailyShortDescription || '');
      setEditDailyPriceVnd(row.inv?.dailyEstimatedPriceVnd || row.priceVnd);
      setEditDailyTags(row.inv?.dailyTags || createEmptyTags());
    }
  };

  // Open Cake Crush Image Studio from any upload/drop trigger
  const launchStudio = (
    target: 'add_master' | 'add_daily' | 'edit_item',
    opts?: { initialUrl?: string | null; initialFile?: File | null }
  ) => {
    setStudioTarget(target);
    setStudioInitialUrl(opts?.initialUrl || null);
    setStudioInitialFile(opts?.initialFile || null);
    setStudioOpen(true);
  };

  const handleStudioConfirmed = async (result: StudioConfirmedResult) => {
    // Save processed image to Media Library under `branch_inventory` folder
    try {
      const assetId = `media-branch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      await saveMediaAsset(staff, {
        id: assetId,
        name: `${effectiveBranch?.shortName || 'Chi nhanh'} - ${result.fileName}`,
        url: result.dataUrl,
        folder: 'branch_inventory',
        width: result.width,
        height: result.height,
        sizeBytes: result.sizeBytes,
        uploadedByUid: staff.uid,
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      // Non-fatal: still apply confirmed processed image to the branch inventory item
      console.warn('Could not mirror branch photo into mediaAssets:', err);
    }

    if (studioTarget === 'add_master') {
      setMasterBranchPhoto(result.dataUrl);
    } else if (studioTarget === 'add_daily') {
      setDailyPhoto(result.dataUrl);
    } else if (studioTarget === 'edit_item') {
      setEditBranchImage(result.dataUrl);
    }

    setStudioOpen(false);
    onToast(
      result.bgRemoved
        ? 'Đã xử lý tách nền & áp dụng ảnh từ Cake Crush Image Studio.'
        : 'Đã áp dụng ảnh đã căn chỉnh từ Cake Crush Image Studio.',
      'success'
    );
  };

  const handleQuickStock = async (
    row: BranchDisplayRow,
    patch: {
      onHandQty?: number;
      reservedQty?: number;
      isActive?: boolean;
      syncStatus?: 'confirmed' | 'unconfirmed';
      reason: string;
    }
  ) => {
    if (!effectiveBranchId) return;
    const nextOnHand = Math.max(0, patch.onHandQty ?? row.onHand);
    const nextReserved = Math.max(0, patch.reservedQty ?? row.reserved);
    const nextActive = patch.isActive ?? row.isActive;
    const nextSync = patch.syncStatus ?? row.syncStatus;

    setBusyId(row.rowKey);
    try {
      await upsertBranchInventoryItem(staff, row.inv, {
        productId: row.productId,
        masterProductId: row.masterProductId,
        productName: row.name,
        branchId: effectiveBranchId,
        sourceType: row.sourceType,
        approvalStatus: row.approvalStatus,
        onHandQty: nextOnHand,
        reservedQty: nextReserved,
        isActive: nextActive,
        syncStatus: nextSync,
        reason: patch.reason,
      });
      onToast(
        `Đã cập nhật tồn kho "${row.name}" (khả dụng ${Math.max(0, nextOnHand - nextReserved)}).`,
        'success'
      );
    } catch {
      onToast('Không thể cập nhật tồn kho. Kiểm tra quyền chi nhánh của tài khoản.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  // Mode A submit: Add product from Product Master to branch inventory
  const handleSubmitAddFromMaster = async () => {
    if (!effectiveBranchId || !selectedMaster) {
      onToast('Vui lòng chọn một sản phẩm từ Product Master.', 'error');
      return;
    }
    if (duplicateMasterRow) {
      onToast('Mẫu bánh & kích thước này đã tồn tại trong tồn kho chi nhánh.', 'error');
      return;
    }

    const varObj = selectedMasterVariant;
    const sizeObj = selectedMasterSizeObj;
    const sizeSlug = slugifyId(sizeObj?.size || masterSize || 'std');
    const varSlug = slugifyId(varObj?.id || 'std');
    // Distinct SKU id per (master product + variant + size) so branch can hold multiple sizes without duplicating Master!
    const existingSameMaster = allBranchRows.some(
      (r) => r.inv !== null && r.productId === selectedMaster.id
    );
    const productId = existingSameMaster
      ? `${selectedMaster.id}-${varSlug}-${sizeSlug}`.slice(0, 110)
      : selectedMaster.id;

    const priceVnd =
      sizeObj?.priceVnd ?? getProductStartingQuote(selectedMaster).fromPriceVnd ?? 250000;

    setSavingForm(true);
    try {
      await upsertBranchInventoryItem(staff, null, {
        productId,
        masterProductId: selectedMaster.id,
        productName: `${selectedMaster.name} (${sizeObj?.label || masterSize})`,
        branchId: effectiveBranchId,
        sourceType: 'master',
        approvalStatus: 'approved',
        onHandQty: Math.max(0, masterQty),
        reservedQty: 0,
        isActive: masterQty > 0,
        syncStatus: 'confirmed',
        customImageUrl: masterBranchPhoto || undefined,
        branchNote: masterNote.trim() || undefined,
        selectedVariantId: varObj?.id,
        selectedVariantLabel: varObj?.label || 'Ổ tròn tiêu chuẩn',
        selectedSize: sizeObj?.label || masterSize,
        selectedFlavor: masterFlavor.trim() || selectedMaster.flavors?.[0] || 'Vani sữa tươi',
        // Branch Staff cannot set a branch price (Firestore rules); the item then follows the Master price.
        overridePriceVnd: staff.role === 'branch_staff' ? undefined : priceVnd,
        reason: `Thêm bánh từ Product Master (${varObj?.label || ''} · ${sizeObj?.label || masterSize})`,
      });
      setAddDrawerOpen(false);
      onToast(
        `Đã thêm "${selectedMaster.name}" vào tồn kho ${effectiveBranch?.shortName || ''}.`,
        'success'
      );
    } catch {
      onToast('Không thể thêm bánh vào tồn kho chi nhánh. Kiểm tra quyền truy cập.', 'error');
    } finally {
      setSavingForm(false);
    }
  };

  // Mode B submit: Create new daily cake at branch (Draft / Pending Approval / Direct Approve for Central Admin)
  const handleSubmitDailyCake = async (targetApproval: InventoryApprovalStatus) => {
    if (!effectiveBranchId) return;

    if (targetApproval !== 'draft') {
      const errs = validateDailyBranchCake({
        dailyCakeName: dailyName,
        dailyCategoryId,
        customImageUrl: dailyPhoto,
        selectedSize: dailySize,
        selectedFlavor: dailyFlavor,
        dailyEstimatedPriceVnd: dailyPriceVnd,
        dailyTags,
      });
      if (errs.length > 0) {
        setDailyErrors(errs);
        onToast('Vui lòng hoàn thiện đầy đủ thông tin và Product Tags bắt buộc.', 'error');
        return;
      }
    } else if (!dailyName.trim()) {
      setDailyErrors(['Cần nhập tối thiểu Tên mẫu bánh để lưu nháp.']);
      return;
    }

    const finalApproval: InventoryApprovalStatus =
      targetApproval === 'approved' && !canApprove
        ? 'pending_approval'
        : targetApproval;

    const productId = `daily-${slugifyId(dailyName).slice(0, 42)}-${Date.now().toString(36)}`;

    setSavingForm(true);
    try {
      await upsertBranchInventoryItem(staff, null, {
        productId,
        productName: dailyName.trim(),
        branchId: effectiveBranchId,
        sourceType: 'daily_custom',
        approvalStatus: finalApproval,
        onHandQty: Math.max(0, dailyQty),
        reservedQty: 0,
        isActive: finalApproval === 'approved' && dailyQty > 0,
        syncStatus: finalApproval === 'approved' ? 'confirmed' : 'unconfirmed',
        customImageUrl: dailyPhoto || undefined,
        branchNote: dailyNote.trim() || undefined,
        selectedVariantLabel: 'Mẫu mới trong ngày',
        selectedSize: dailySize.trim(),
        selectedFlavor: dailyFlavor.trim(),
        dailyCakeName: dailyName.trim(),
        dailyCategoryId,
        dailyShortDescription: dailyShortDesc.trim(),
        dailyEstimatedPriceVnd: Math.max(0, dailyPriceVnd),
        dailyTags,
        allowQuickWriting: dailyAllowWriting,
        reason:
          finalApproval === 'approved'
            ? 'Tạo & mở bán ngay mẫu bánh mới trong ngày'
            : finalApproval === 'pending_approval'
              ? 'Tạo mẫu bánh mới trong ngày và gửi duyệt công khai'
              : 'Lưu nháp mẫu bánh mới trong ngày',
      });
      setAddDrawerOpen(false);
      onToast(
        finalApproval === 'approved'
          ? `Đã tạo & mở bán "${dailyName.trim()}" tại ${effectiveBranch?.shortName || ''}.`
          : finalApproval === 'pending_approval'
            ? `Đã gửi duyệt mẫu bánh "${dailyName.trim()}" tới Central Admin.`
            : `Đã lưu bản nháp "${dailyName.trim()}" tại chi nhánh.`,
        'success'
      );
    } catch {
      onToast('Không thể lưu mẫu bánh mới trong ngày. Kiểm tra quyền chi nhánh.', 'error');
    } finally {
      setSavingForm(false);
    }
  };

  // Save Edit Drawer changes
  const handleSaveEdit = async (nextApprovalOverride?: InventoryApprovalStatus) => {
    if (!editingRow || !effectiveBranchId) return;
    const isDaily = editingRow.sourceType === 'daily_custom';
    const nextApproval = nextApprovalOverride ?? editingRow.approvalStatus;

    if (isDaily && nextApproval === 'pending_approval') {
      const errs = validateDailyBranchCake({
        dailyCakeName: editDailyName,
        dailyCategoryId: editDailyCategoryId,
        customImageUrl: editBranchImage,
        selectedSize: editSize,
        selectedFlavor: editFlavor,
        dailyEstimatedPriceVnd: editDailyPriceVnd,
        dailyTags: editDailyTags,
      });
      if (errs.length > 0) {
        onToast(errs[0], 'error');
        return;
      }
    }

    setSavingForm(true);
    try {
      await upsertBranchInventoryItem(staff, editingRow.inv, {
        productId: editingRow.productId,
        masterProductId: editingRow.masterProductId,
        productName: isDaily ? editDailyName.trim() || editingRow.name : editingRow.name,
        branchId: effectiveBranchId,
        sourceType: editingRow.sourceType,
        approvalStatus: nextApproval,
        onHandQty: Math.max(0, editOnHand),
        reservedQty: Math.max(0, editReserved),
        isActive: isDaily && nextApproval !== 'approved' ? false : editIsActive,
        syncStatus: editSyncStatus,
        customImageUrl: editBranchImage,
        branchNote: editBranchNote.trim(),
        selectedVariantLabel: editVariantLabel.trim() || editingRow.variantLabel,
        selectedSize: editSize.trim() || editingRow.sizeLabel,
        selectedFlavor: editFlavor.trim() || editingRow.flavorLabel,
        dailyCakeName: isDaily ? editDailyName.trim() : undefined,
        dailyCategoryId: isDaily ? editDailyCategoryId : undefined,
        dailyShortDescription: isDaily ? editDailyShortDesc.trim() : undefined,
        dailyEstimatedPriceVnd: isDaily ? Math.max(0, editDailyPriceVnd) : undefined,
        dailyTags: isDaily ? editDailyTags : undefined,
        reason: editReason.trim() || 'Chỉnh sửa tồn kho & thông tin chi nhánh',
      });
      setEditingRow(null);
      onToast(`Đã lưu thay đổi cho "${isDaily ? editDailyName : editingRow.name}".`, 'success');
    } catch {
      onToast('Không thể lưu chỉnh sửa tồn kho chi nhánh.', 'error');
    } finally {
      setSavingForm(false);
    }
  };

  const handleReviewDaily = async (decision: 'approved' | 'rejected') => {
    if (!editingRow?.inv || !canApprove) return;
    setSavingForm(true);
    try {
      await reviewDailyBranchCake(staff, editingRow.inv, decision, rejectReasonInput.trim());
      setEditingRow(null);
      onToast(
        decision === 'approved'
          ? `Đã duyệt công khai "${editingRow.name}" lên trang Có sẵn hôm nay.`
          : `Đã chuyển "${editingRow.name}" sang trạng thái cần chỉnh sửa.`,
        decision === 'approved' ? 'success' : 'info'
      );
    } catch {
      onToast('Không thể thực hiện thao tác duyệt.', 'error');
    } finally {
      setSavingForm(false);
    }
  };

  const handleDeleteRow = async () => {
    if (!editingRow?.inv || !canDelete) return;
    if (
      !window.confirm(
        `Xoá "${editingRow.name}" khỏi tồn kho ${effectiveBranch?.shortName || ''}?\nSố lượng, ảnh và ghi chú của dòng này sẽ mất và không khôi phục được.`
      )
    ) {
      return;
    }
    setSavingForm(true);
    try {
      await deleteBranchInventoryItem(staff, editingRow.inv, editingRow.name);
      setEditingRow(null);
      onToast(`Đã xoá "${editingRow.name}" khỏi tồn kho.`, 'success');
    } catch {
      onToast('Không thể xoá dòng tồn kho này.', 'error');
    } finally {
      setSavingForm(false);
    }
  };

  const toggleTagValue = (
    setter: React.Dispatch<React.SetStateAction<ProductTagValues>>,
    groupKey: keyof ProductTagValues,
    value: string,
    multi: boolean
  ) => {
    setter((prev) => {
      const next = { ...prev };
      if (multi) {
        const arr = Array.isArray(next[groupKey]) ? [...(next[groupKey] as string[])] : [];
        (next as Record<string, unknown>)[groupKey] = arr.includes(value)
          ? arr.filter((v) => v !== value)
          : [...arr, value];
      } else {
        (next as Record<string, unknown>)[groupKey] = next[groupKey] === value ? undefined : value;
      }
      return next;
    });
  };

  if (allowedBranches.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2">
        <AlertCircle className="w-7 h-7 text-amber-600 mx-auto" />
        <p className="text-sm font-bold text-[#000F7F]">Tài khoản chưa được gán chi nhánh</p>
        <p className="text-xs text-slate-500">
          Liên hệ Central Admin để cấp quyền chi nhánh trước khi cập nhật tồn kho bánh sẵn.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#000F7F] tracking-tight">
            Tồn kho chi nhánh · Có sẵn hôm nay
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Số khả dụng = Tồn thực tế − Đang giữ chỗ (không âm). Ảnh thực tế chi nhánh ưu tiên hiển thị trên{' '}
            <span className="font-mono text-xs text-[#000F7F]">/banh-san</span> mà không ghi đè Product Master.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-[#000F7F] hover:border-[#000F7F] transition-colors"
          >
            <History className="w-4 h-4 text-[#F0547A]" />
            <span>Lịch sử ({branchLogs.length})</span>
          </button>

          {(canStock || canDaily) && <button
            type="button"
            onClick={() => openAddDrawer(canStock ? 'master' : 'daily')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#000F7F] text-white text-xs font-bold hover:bg-[#F0547A] transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm bánh có sẵn</span>
          </button>}
        </div>
      </div>

      {/* Branch Tabs (scoped strictly to allowedBranches) */}
      <div className="flex flex-wrap items-center gap-2">
        {allowedBranches.map((branch) => {
          const active = branch.id === effectiveBranchId;
          const pendingInBranch = inventory.filter(
            (i) => i.branchId === branch.id && i.approvalStatus === 'pending_approval'
          ).length;
          return (
            <button
              key={branch.id}
              type="button"
              onClick={() => setSelectedBranchId(branch.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition-colors ${
                active
                  ? 'bg-[#000F7F] text-white border-[#000F7F]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-[#F0547A]'
              }`}
            >
              <Store className={`w-3.5 h-3.5 ${active ? 'text-[#FFE6EC]' : 'text-[#F0547A]'}`} />
              <span>{branch.shortName}</span>
              {pendingInBranch > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-extrabold ${
                    active ? 'bg-[#F0547A] text-white' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {pendingInBranch}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Pending Daily Cakes Approval Notice */}
      {pendingApprovalCount > 0 && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-amber-900">
            <Clock className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              Có <strong>{pendingApprovalCount}</strong> mẫu bánh mới trong ngày tại{' '}
              <strong>{effectiveBranch?.shortName}</strong> đang chờ duyệt trước khi hiển thị công khai.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setStatusFilter('pending_approval')}
            className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-bold hover:bg-amber-700 transition-colors"
          >
            Xem danh sách chờ duyệt
          </button>
        </div>
      )}

      {/* Search & Status Filter */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm tên bánh, dòng bánh, hương vị hoặc ghi chú..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#000F7F]"
          />
        </div>
        <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
          {(
            [
              ['all', 'Tất cả'],
              ['in_stock', 'Đang còn hàng'],
              ['low', 'Sắp hết (≤2)'],
              ['out', 'Hết / Tạm ẩn'],
              ['unconfirmed', 'Chưa xác nhận kho'],
              ['daily', 'Mẫu trong ngày'],
              ['pending_approval', 'Nháp / Chờ duyệt'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`px-3 py-2 rounded-xl border transition-colors ${
                statusFilter === key
                  ? 'bg-[#FFE6EC] text-[#000F7F] border-[#F0547A]/40 font-bold'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Inventory Table */}
      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-[#FAF8F5] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Bánh có sẵn</th>
                <th className="px-4 py-3 text-center">Tồn thực tế</th>
                <th className="px-4 py-3 text-center">Đang giữ chỗ</th>
                <th className="px-4 py-3 text-center">Khả dụng</th>
                <th className="px-4 py-3">Trạng thái bán & Duyệt</th>
                <th className="px-4 py-3">Cập nhật gần nhất</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-sm text-slate-500">
                    Không tìm thấy mẫu bánh nào phù hợp bộ lọc tại chi nhánh này.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => {
                  const isBusy = busyId === row.rowKey || !canEditRow(row);
                  const approvalMeta = APPROVAL_BADGE[row.approvalStatus];
                  const isBlockedByApproval =
                    row.sourceType === 'daily_custom' && row.approvalStatus !== 'approved';

                  return (
                    <tr key={row.rowKey} className="hover:bg-[#FAF8F5]/70">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => openEditDrawer(row)}
                            className="relative w-14 h-14 rounded-xl overflow-hidden bg-[#FFE6EC]/45 border border-slate-200/80 shrink-0 group"
                            title="Bấm để chỉnh sửa & đổi ảnh thực tế"
                          >
                            <img
                              src={row.displayImage}
                              alt={row.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                            {row.hasBranchImage && (
                              <span
                                className="absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full bg-[#000F7F] text-white flex items-center justify-center"
                                title="Đang dùng ảnh thực tế riêng của chi nhánh"
                              >
                                <Camera className="w-2.5 h-2.5" />
                              </span>
                            )}
                          </button>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditDrawer(row)}
                                className="font-bold text-[#000F7F] hover:text-[#F0547A] leading-snug text-left"
                              >
                                {row.name}
                              </button>
                              {row.sourceType === 'daily_custom' && (
                                <span className="px-1.5 py-0.5 rounded bg-[#FFE6EC] text-[#000F7F] text-[10px] font-extrabold">
                                  Mẫu trong ngày
                                </span>
                              )}
                              {row.hasBranchImage && row.sourceType === 'master' && (
                                <span className="px-1.5 py-0.5 rounded bg-blue-50 text-[#000F7F] text-[10px] font-bold">
                                  Ảnh chi nhánh
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                              {row.variantLabel} · {row.sizeLabel} · {row.flavorLabel} ·{' '}
                              <strong className="text-slate-700">{formatVnd(row.priceVnd)}</strong>
                            </p>
                            {row.branchNote && (
                              <p className="text-[11px] text-[#F0547A] truncate max-w-xs mt-0.5">
                                Ghi chú: {row.branchNote}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* On-Hand Quick +/- */}
                      <td className="px-4 py-3.5 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy || row.onHand <= 0}
                            onClick={() =>
                              handleQuickStock(row, {
                                onHandQty: Math.max(0, row.onHand - 1),
                                syncStatus: 'confirmed',
                                reason: 'Giảm nhanh -1 tồn quầy',
                              })
                            }
                            className="w-7 h-7 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-700 hover:border-[#000F7F] disabled:opacity-35"
                            aria-label="Giảm tồn thực tế"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center font-mono font-extrabold text-[#000F7F] tabular-nums">
                            {row.onHand}
                          </span>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleQuickStock(row, {
                                onHandQty: row.onHand + 1,
                                isActive: isBlockedByApproval ? false : true,
                                syncStatus: 'confirmed',
                                reason: 'Tăng nhanh +1 tồn quầy',
                              })
                            }
                            className="w-7 h-7 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-700 hover:border-[#000F7F] disabled:opacity-35"
                            aria-label="Tăng tồn thực tế"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>

                      {/* Reserved Quick +/- */}
                      <td className="px-4 py-3.5 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy || row.reserved <= 0}
                            onClick={() =>
                              handleQuickStock(row, {
                                reservedQty: Math.max(0, row.reserved - 1),
                                reason: 'Giảm giữ chỗ -1',
                              })
                            }
                            className="w-7 h-7 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:border-[#000F7F] disabled:opacity-35"
                            aria-label="Giảm giữ chỗ"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center font-mono font-bold text-slate-600 tabular-nums">
                            {row.reserved}
                          </span>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleQuickStock(row, {
                                reservedQty: row.reserved + 1,
                                reason: 'Tăng giữ chỗ khách đặt +1',
                              })
                            }
                            className="w-7 h-7 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:border-[#000F7F] disabled:opacity-35"
                            aria-label="Tăng giữ chỗ"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>

                      {/* Available Computed */}
                      <td className="px-4 py-3.5 text-center tabular-nums">
                        <span
                          className={`font-mono text-base font-extrabold ${
                            isBlockedByApproval || row.syncStatus === 'unconfirmed'
                              ? 'text-amber-700'
                              : !row.isActive || row.available === 0
                                ? 'text-slate-400'
                                : row.available <= 2
                                  ? 'text-amber-600'
                                  : 'text-emerald-700'
                          }`}
                        >
                          {row.available}
                        </span>
                      </td>

                      {/* Active, Sync & Approval Status */}
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          {isBlockedByApproval ? (
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border font-bold ${approvalMeta.cls}`}
                            >
                              <Clock className="w-3 h-3" />
                              <span>{approvalMeta.label}</span>
                            </span>
                          ) : (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleQuickStock(row, {
                                    isActive: !row.isActive,
                                    reason: !row.isActive ? 'Mở bán tại quầy' : 'Tạm ẩn trên web',
                                  })
                                }
                                className={`px-2.5 py-1 rounded-lg border font-bold transition-colors ${
                                  row.isActive
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                    : 'border-slate-200 bg-slate-100 text-slate-500'
                                }`}
                              >
                                {row.isActive ? 'Đang mở bán' : 'Tạm ẩn'}
                              </button>

                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleQuickStock(row, {
                                    syncStatus:
                                      row.syncStatus === 'confirmed' ? 'unconfirmed' : 'confirmed',
                                    reason:
                                      row.syncStatus === 'confirmed'
                                        ? 'Đánh dấu chưa xác nhận tồn kho'
                                        : 'Xác nhận đã kiểm kho thực tế',
                                  })
                                }
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border font-semibold transition-colors ${
                                  row.syncStatus === 'confirmed'
                                    ? 'border-slate-200 bg-white text-slate-600 hover:border-[#000F7F]'
                                    : 'border-amber-300 bg-amber-50 text-amber-800'
                                }`}
                              >
                                {row.syncStatus === 'confirmed' ? (
                                  <>
                                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                    <span>Đã xác nhận</span>
                                  </>
                                ) : (
                                  <>
                                    <AlertCircle className="w-3 h-3 text-amber-600" />
                                    <span>Chưa xác nhận</span>
                                  </>
                                )}
                              </button>
                            </>
                          )}
                        </div>
                      </td>

                      {/* Last Updated */}
                      <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                        {row.inv ? (
                          <>
                            <p className="font-semibold text-slate-700">
                              {row.inv.updatedByName || 'Nhân viên'}
                            </p>
                            <p className="text-[11px] text-slate-400 tabular-nums">
                              {new Date(row.inv.updatedAt).toLocaleString('vi-VN')}
                            </p>
                          </>
                        ) : (
                          <span className="text-slate-400">Chưa khởi tạo</span>
                        )}
                      </td>

                      {/* Edit Action */}
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditDrawer(row)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-[#000F7F] hover:bg-[#000F7F] hover:text-white hover:border-[#000F7F] transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>{canEditRow(row) ? 'Chỉnh sửa' : 'Xem'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* =====================================================================
          DRAWER 1: + THÊM BÁNH CÓ SẴN (A. Chọn từ Product Master | B. Tạo mẫu bánh mới trong ngày)
         ===================================================================== */}
      {addDrawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex justify-end"
          onClick={() => setAddDrawerOpen(false)}
        >
          <div
            className="w-full max-w-3xl bg-white h-full overflow-y-auto shadow-2xl border-l border-slate-200 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="sticky top-0 z-20 bg-white border-b border-slate-200 px-6 py-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-[#000F7F] flex items-center gap-2">
                    <PackagePlus className="w-4 h-4 text-[#F0547A]" />
                    <span>Thêm bánh có sẵn · {effectiveBranch?.shortName}</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Chọn từ Product Master để tránh trùng lặp, hoặc tạo mẫu bánh mới phát sinh trong ngày tại chi nhánh.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAddDrawerOpen(false)}
                  className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Mode Switcher Tabs */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#FAF8F5] border border-slate-200 text-xs font-bold">
                <button
                  type="button"
                  disabled={!canStock}
                  onClick={() => setAddMode('master')}
                  className={`disabled:opacity-40 py-2.5 px-3 rounded-lg transition-colors ${
                    addMode === 'master'
                      ? 'bg-[#000F7F] text-white shadow-xs'
                      : 'text-slate-600 hover:text-[#000F7F]'
                  }`}
                >
                  A. Chọn từ Product Master
                </button>
                <button
                  type="button"
                  disabled={!canDaily}
                  onClick={() => setAddMode('daily')}
                  className={`disabled:opacity-40 py-2.5 px-3 rounded-lg transition-colors ${
                    addMode === 'daily'
                      ? 'bg-[#000F7F] text-white shadow-xs'
                      : 'text-slate-600 hover:text-[#000F7F]'
                  }`}
                >
                  B. Tạo mẫu bánh mới trong ngày
                </button>
              </div>
            </div>

            {/* Mode A Body: Pick from Product Master */}
            {addMode === 'master' && (
              <>
                <div className="p-6 space-y-5 flex-1 text-xs">
                  {/* Search Master */}
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={masterSearch}
                        onChange={(e) => setMasterSearch(e.target.value)}
                        placeholder="Tìm sản phẩm trong Product Master theo tên, mã CC-..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#000F7F]"
                      />
                    </div>
                    <select
                      value={masterCategoryFilter}
                      onChange={(e) => setMasterCategoryFilter(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
                    >
                      <option value="all">Tất cả dòng bánh</option>
                      {CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Master Product Quick Picker Grid */}
                  <div className="max-h-56 overflow-y-auto border border-slate-200 rounded-2xl p-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2 bg-[#FAF8F5]/60">
                    {filteredMasterProducts.map((prod) => {
                      const active = selectedMaster?.id === prod.id;
                      const quote = getProductStartingQuote(prod);
                      return (
                        <button
                          key={prod.id}
                          type="button"
                          onClick={() => handleSelectMasterProduct(prod)}
                          className={`flex items-center gap-3 p-2.5 rounded-xl border text-left transition-all ${
                            active
                              ? 'border-[#000F7F] bg-[#FFE6EC]/50 ring-1 ring-[#000F7F]'
                              : 'border-slate-200 bg-white hover:border-[#F0547A]'
                          }`}
                        >
                          <img
                            src={prod.photos[0] || '/assets/aistudio/image_d2b4ca1b.png'}
                            alt={prod.name}
                            className="w-12 h-12 rounded-lg object-contain bg-[#FAF8F5] p-1 border border-slate-100 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-[#000F7F] truncate">{prod.name}</p>
                            <p className="text-[11px] text-slate-500 truncate">
                              {catNameMap.get(prod.categoryId) || prod.categoryId} ·{' '}
                              {quote.fromPriceVnd ? `Từ ${formatVnd(quote.fromPriceVnd)}` : 'Tư vấn'}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Selected Master Configuration */}
                  {selectedMaster ? (
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-[#F0547A]">
                            Đang chọn từ Product Master · {selectedMaster.code}
                          </p>
                          <h3 className="text-base font-extrabold text-[#000F7F]">
                            {selectedMaster.name}
                          </h3>
                        </div>
                        <span className="font-mono text-sm font-extrabold text-[#000F7F] tabular-nums">
                          {formatVnd(
                            selectedMasterSizeObj?.priceVnd ??
                              getProductStartingQuote(selectedMaster).fromPriceVnd ??
                              250000
                          )}
                        </span>
                      </div>

                      {duplicateMasterRow && (
                        <div className="rounded-xl bg-amber-50 border border-amber-300 p-3.5 flex flex-wrap items-center justify-between gap-2 text-amber-900">
                          <div className="flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>
                              Phiên bản & kích thước này <strong>đã có trong tồn kho {effectiveBranch?.shortName}</strong> (không tạo trùng).
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setAddDrawerOpen(false);
                              openEditDrawer(duplicateMasterRow);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#000F7F] text-white font-bold hover:bg-[#F0547A]"
                          >
                            Mở chỉnh sửa mẫu này
                          </button>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            Phiên bản bánh (Variant)
                          </label>
                          <select
                            value={masterVariantId}
                            onChange={(e) => {
                              const nextVarId = e.target.value;
                              setMasterVariantId(nextVarId);
                              const nextVar = selectedMaster.variants.find((v) => v.id === nextVarId);
                              const nextSizes = nextVar ? getVariantSizes(selectedMaster, nextVar) : [];
                              setMasterSize(nextSizes[0]?.size || '16');
                            }}
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 bg-white font-semibold"
                          >
                            {selectedMaster.variants.map((v) => (
                              <option key={v.id} value={v.id}>
                                {v.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            Kích thước (theo bảng giá Master)
                          </label>
                          {selectedMasterSizes.length > 0 ? (
                            <select
                              value={masterSize}
                              onChange={(e) => setMasterSize(e.target.value)}
                              className="w-full rounded-xl border border-slate-200 px-3 py-2 bg-white font-semibold"
                            >
                              {selectedMasterSizes.map((sz) => (
                                <option key={sz.size} value={sz.size}>
                                  {sz.label} · {formatVnd(sz.priceVnd)}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="text"
                              value={masterSize}
                              onChange={(e) => setMasterSize(e.target.value)}
                              className="w-full rounded-xl border border-slate-200 px-3 py-2"
                            />
                          )}
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Hương vị</label>
                          <input
                            type="text"
                            list="master-flavor-options"
                            value={masterFlavor}
                            onChange={(e) => setMasterFlavor(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 px-3 py-2"
                          />
                          <datalist id="master-flavor-options">
                            {(selectedMaster.flavors || []).map((f) => (
                              <option key={f} value={f} />
                            ))}
                          </datalist>
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            Số lượng có sẵn tại {effectiveBranch?.shortName} *
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={500}
                            value={masterQty}
                            onChange={(e) => setMasterQty(Math.max(0, Number(e.target.value)))}
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono font-extrabold text-[#000F7F] tabular-nums"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block font-bold text-slate-700 mb-1">
                            Ghi chú riêng của chi nhánh (tuỳ chọn)
                          </label>
                          <input
                            type="text"
                            value={masterNote}
                            onChange={(e) => setMasterNote(e.target.value)}
                            placeholder="VD: Trang trí nơ hồng nhạt, dâu tươi Đà Lạt trưng bày quầy sáng nay"
                            className="w-full rounded-xl border border-slate-200 px-3 py-2"
                          />
                        </div>
                      </div>

                      {/* Branch Actual Photo via Image Studio */}
                      <div className="rounded-xl bg-[#FAF8F5] border border-slate-200 p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="font-bold text-[#000F7F]">
                              Ảnh thực tế riêng tại chi nhánh (tuỳ chọn)
                            </p>
                            <p className="text-[11px] text-slate-500">
                              Ưu tiên hiển thị khi khách xem tồn kho {effectiveBranch?.shortName}. Không ghi đè ảnh Product Master.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              launchStudio('add_master', {
                                initialUrl: masterBranchPhoto || null,
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#000F7F] text-white font-bold hover:bg-[#F0547A] transition-colors"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-[#FFE6EC]" />
                            <span>Mở Image Studio</span>
                          </button>
                        </div>

                        <div className="flex items-center gap-4">
                          <div className="w-24 h-24 rounded-2xl border border-slate-200 bg-white overflow-hidden flex items-center justify-center shrink-0">
                            <img
                              src={
                                masterBranchPhoto ||
                                selectedMaster.photos[0] ||
                                '/assets/aistudio/image_d2b4ca1b.png'
                              }
                              alt={selectedMaster.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="space-y-1.5 text-[11px] text-slate-600">
                            <p className="font-bold text-[#000F7F]">
                              {masterBranchPhoto
                                ? 'Đang dùng ảnh thực tế chi nhánh (đã qua Image Studio)'
                                : 'Đang dùng ảnh mặc định từ Product Master'}
                            </p>
                            {masterBranchPhoto && (
                              <button
                                type="button"
                                onClick={() => setMasterBranchPhoto('')}
                                className="inline-flex items-center gap-1 text-red-600 font-bold hover:underline"
                              >
                                <RotateCcw className="w-3 h-3" />
                                Dùng lại ảnh gốc Product Master
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-slate-500">
                      Chọn một sản phẩm ở danh sách phía trên để cấu hình size, hương vị và số lượng tại chi nhánh.
                    </div>
                  )}
                </div>

                <div className="sticky bottom-0 bg-white border-t border-slate-200 px-6 py-4 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAddDrawerOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    disabled={!selectedMaster || Boolean(duplicateMasterRow) || savingForm}
                    onClick={handleSubmitAddFromMaster}
                    className="px-5 py-2.5 rounded-xl bg-[#000F7F] text-white text-xs font-bold hover:bg-[#F0547A] transition-colors disabled:opacity-40"
                  >
                    {savingForm ? 'Đang thêm...' : 'Thêm vào tồn kho chi nhánh'}
                  </button>
                </div>
              </>
            )}

            {/* Mode B Body: Create Daily Custom Cake */}
            {addMode === 'daily' && (
              <>
                <div className="p-6 space-y-5 flex-1 text-xs">
                  <div className="rounded-xl bg-[#FFE6EC]/55 border border-[#F0547A]/25 px-4 py-3 text-[#000F7F]">
                    <p className="font-bold">
                      Mẫu bánh mới trong ngày chỉ áp dụng riêng tại {effectiveBranch?.shortName}
                    </p>
                    <p className="text-[11px] text-slate-700 mt-0.5">
                      Không tự động ghi đè lên Product Master hay bảng giá hệ thống. Có thể lưu nháp hoặc gửi Central Admin duyệt trước khi hiển thị công khai.
                    </p>
                  </div>

                  {dailyErrors.length > 0 && (
                    <div className="rounded-xl bg-red-50 border border-red-200 p-4 space-y-1 text-red-800">
                      <p className="font-bold">Vui lòng kiểm tra lại thông tin bắt buộc:</p>
                      <ul className="list-disc pl-4 space-y-0.5">
                        {dailyErrors.map((err, i) => (
                          <li key={i}>{err}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Daily Cake Photo Upload + Drag & Drop -> Image Studio */}
                  <div className="space-y-2">
                    <label className="block font-bold text-[#000F7F]">
                      Ảnh thực tế của mẫu bánh * (Tích hợp Image Studio)
                    </label>
                    <div
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        const file = e.dataTransfer.files?.[0];
                        if (file) launchStudio('add_daily', { initialFile: file });
                      }}
                      className="rounded-2xl border-2 border-dashed border-slate-300 bg-[#FAF8F5] p-4 flex flex-col sm:flex-row items-center gap-4"
                    >
                      <div className="w-28 h-28 rounded-2xl bg-white border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                        {dailyPhoto ? (
                          <img src={dailyPhoto} alt={dailyName} className="w-full h-full object-cover" />
                        ) : (
                          <Upload className="w-7 h-7 text-slate-300" />
                        )}
                      </div>
                      <div className="flex-1 space-y-2 text-center sm:text-left">
                        <p className="font-bold text-[#000F7F]">
                          {dailyPhoto
                            ? 'Ảnh thực tế đã sẵn sàng'
                            : 'Kéo thả ảnh thực tế vào đây hoặc mở Cake Crush Image Studio'}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Tách nền tự động, đặt trên nền chuẩn Cake Crush (Kem / Hồng nhạt / Trắng / Xanh) và giữ nguyên chiếc bánh thật.
                        </p>
                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              launchStudio('add_daily', { initialUrl: dailyPhoto || null })
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#000F7F] text-white font-bold hover:bg-[#F0547A]"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-[#FFE6EC]" />
                            <span>{dailyPhoto ? 'Chỉnh sửa lại ảnh' : 'Tải ảnh & Mở Image Studio'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Basic Info */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Tên mẫu bánh *</label>
                      <input
                        type="text"
                        value={dailyName}
                        onChange={(e) => setDailyName(e.target.value)}
                        placeholder="VD: Kem Sữa Tươi Dâu Phối Nơ Xanh (16cm)"
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Dòng bánh *</label>
                      <select
                        value={dailyCategoryId}
                        onChange={(e) => setDailyCategoryId(e.target.value as CategoryId)}
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2 bg-white font-semibold"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block font-bold text-slate-700 mb-1">Mô tả ngắn</label>
                      <input
                        type="text"
                        value={dailyShortDesc}
                        onChange={(e) => setDailyShortDesc(e.target.value)}
                        placeholder="VD: Cốt vani mềm mịn, kem sữa tươi ít ngọt, trang trí dâu tươi và nơ xanh pastel."
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Kích thước (Size) *</label>
                      <input
                        type="text"
                        value={dailySize}
                        onChange={(e) => setDailySize(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 mb-1.5"
                      />
                      <div className="flex flex-wrap gap-1">
                        {QUICK_SIZE_PRESETS.map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => setDailySize(sz)}
                            className={`px-2 py-0.5 rounded border text-[10px] font-bold ${
                              dailySize === sz
                                ? 'bg-[#000F7F] text-white border-[#000F7F]'
                                : 'bg-white text-slate-600 border-slate-200'
                            }`}
                          >
                            {sz}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Hương vị *</label>
                      <input
                        type="text"
                        value={dailyFlavor}
                        onChange={(e) => setDailyFlavor(e.target.value)}
                        placeholder="VD: Vani dâu tươi, Socola đậm, Matcha..."
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Giá dự kiến (VND) *</label>
                      <input
                        type="number"
                        min={0}
                        step={10000}
                        value={dailyPriceVnd}
                        onChange={(e) => setDailyPriceVnd(Math.max(0, Number(e.target.value)))}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono font-extrabold text-[#000F7F] tabular-nums"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Số lượng tại quầy hôm nay *
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={200}
                        value={dailyQty}
                        onChange={(e) => setDailyQty(Math.max(0, Number(e.target.value)))}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono font-extrabold text-[#000F7F] tabular-nums"
                      />
                    </div>

                    <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3">
                      <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={dailyAllowWriting}
                          onChange={(e) => setDailyAllowWriting(e.target.checked)}
                          className="accent-[#000F7F]"
                        />
                        <span>Hỗ trợ viết chữ nhanh miễn phí trên mặt bánh</span>
                      </label>
                    </div>
                  </div>

                  {/* Mandatory Product Tags */}
                  <div className="space-y-3.5 border-t border-slate-200 pt-4">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#000F7F]">
                        Product Tags bắt buộc (Đồng bộ Bộ lọc thông minh)
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Bắt buộc chọn Độ ngọt, Hương vị, Khẩu phần và Hình thức bánh trước khi gửi duyệt công khai.
                      </p>
                    </div>

                    {tagConfig.groups.map((group) => {
                      const isMandatory = ['sweetness', 'flavors', 'servingRange', 'format'].includes(
                        group.key
                      );
                      const currentVal = dailyTags[group.key];
                      return (
                        <div key={group.key} className="space-y-1.5">
                          <p className="font-bold text-slate-700">
                            {group.label}{' '}
                            {isMandatory && <span className="text-[#F0547A]">* Bắt buộc</span>}
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {group.options
                              .filter((o) => o.active)
                              .map((opt) => {
                                const selected = Array.isArray(currentVal)
                                  ? currentVal.includes(opt.value)
                                  : currentVal === opt.value;
                                return (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() =>
                                      toggleTagValue(setDailyTags, group.key, opt.value, group.multiSelect)
                                    }
                                    className={`px-2.5 py-1.5 rounded-lg border font-semibold transition-colors ${
                                      selected
                                        ? 'bg-[#000F7F] text-white border-[#000F7F]'
                                        : 'bg-white text-slate-600 border-slate-200 hover:border-[#F0547A]'
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                );
                              })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="sticky bottom-0 bg-white border-t border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={savingForm}
                    onClick={() => handleSubmitDailyCake('draft')}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50"
                  >
                    Lưu bản nháp
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={savingForm}
                      onClick={() => handleSubmitDailyCake('pending_approval')}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FFE6EC] text-[#000F7F] text-xs font-extrabold hover:bg-[#F0547A] hover:text-white transition-colors"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Gửi duyệt công khai</span>
                    </button>

                    {canApprove && (
                      <button
                        type="button"
                        disabled={savingForm}
                        onClick={() => handleSubmitDailyCake('approved')}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#000F7F] text-white text-xs font-bold hover:bg-[#F0547A] transition-colors"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Duyệt & Mở bán ngay</span>
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          DRAWER 2: CHỈNH SỬA BÁNH CÓ SẴN TẠI CHI NHÁNH
         ===================================================================== */}
      {editingRow && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex justify-end"
          onClick={() => setEditingRow(null)}
        >
          <div
            className="w-full max-w-2xl bg-white h-full overflow-y-auto shadow-2xl border-l border-slate-200 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-extrabold text-[#000F7F] truncate">
                    {editingRow.name}
                  </h2>
                  {editingRow.sourceType === 'daily_custom' && (
                    <span
                      className={`px-2 py-0.5 rounded-md border text-[10px] font-bold shrink-0 ${
                        APPROVAL_BADGE[editingRow.approvalStatus].cls
                      }`}
                    >
                      {APPROVAL_BADGE[editingRow.approvalStatus].label}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Chi nhánh: <strong>{effectiveBranch?.shortName}</strong> ·{' '}
                  {editingRow.inv
                    ? `Cập nhật gần nhất: ${new Date(editingRow.inv.updatedAt).toLocaleString('vi-VN')} (${editingRow.inv.updatedByName || 'Nhân viên'})`
                    : 'Chưa có bản ghi tồn kho'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingRow(null)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 flex-1 text-xs">
              {/* Approval Bar for Daily Cakes */}
              {editingRow.sourceType === 'daily_custom' &&
                editingRow.approvalStatus !== 'approved' &&
                canApprove && (
                  <div className="rounded-2xl bg-amber-50 border border-amber-300 p-4 space-y-3">
                    <p className="font-extrabold text-amber-950 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-amber-700" />
                      <span>Phê duyệt mẫu bánh mới trong ngày</span>
                    </p>
                    <input
                      type="text"
                      value={rejectReasonInput}
                      onChange={(e) => setRejectReasonInput(e.target.value)}
                      placeholder="Lý do từ chối / yêu cầu sửa (nếu từ chối)..."
                      className="w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={savingForm}
                        onClick={() => handleReviewDaily('approved')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Duyệt & Công khai trên /banh-san</span>
                      </button>
                      <button
                        type="button"
                        disabled={savingForm}
                        onClick={() => handleReviewDaily('rejected')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-red-300 bg-white text-red-700 font-bold hover:bg-red-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Yêu cầu chỉnh sửa lại</span>
                      </button>
                    </div>
                  </div>
                )}

              {editingRow.inv?.rejectionReason && editingRow.approvalStatus === 'rejected' && (
                <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-red-800">
                  <p className="font-bold">Phản hồi từ người duyệt:</p>
                  <p className="mt-0.5">{editingRow.inv.rejectionReason}</p>
                </div>
              )}

              {/* Large Thumbnail + Branch Actual Image Studio */}
              <div className="rounded-2xl bg-[#FAF8F5] border border-slate-200 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const file = e.dataTransfer.files?.[0];
                      if (file) launchStudio('edit_item', { initialFile: file });
                    }}
                    className="relative w-36 h-36 rounded-2xl bg-white border-2 border-slate-200 overflow-hidden shrink-0 shadow-xs"
                  >
                    <img
                      src={editBranchImage || editingRow.defaultImage}
                      alt={editingRow.name}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-1.5 left-1.5 right-1.5 text-center py-0.5 rounded-md bg-slate-900/75 text-white text-[10px] font-bold">
                      {editBranchImage ? 'Ảnh thực tế chi nhánh' : 'Ảnh mặc định Master'}
                    </span>
                  </div>

                  <div className="flex-1 space-y-2.5 text-center sm:text-left">
                    <p className="font-extrabold text-[#000F7F] text-sm">
                      Hình ảnh trưng bày tại {effectiveBranch?.shortName}
                    </p>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Thay ảnh chụp thực tế tại quầy (hỗ trợ kéo thả vào khung ảnh). Ảnh riêng chỉ áp dụng cho chi nhánh này khi khách xem trên trang Có sẵn hôm nay, <strong>không ghi đè Product Master</strong>.
                    </p>
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          launchStudio('edit_item', {
                            initialUrl: editBranchImage || editingRow.defaultImage,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#000F7F] text-white font-bold hover:bg-[#F0547A] transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#FFE6EC]" />
                        <span>Đổi / Xử lý ảnh (Image Studio)</span>
                      </button>

                      {editBranchImage && editingRow.sourceType === 'master' && (
                        <button
                          type="button"
                          onClick={() => setEditBranchImage('')}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 font-bold hover:text-red-600"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Dùng ảnh Master</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Quantity & Sale Status */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tồn thực tế</label>
                  <input
                    type="number"
                    min={0}
                    max={500}
                    value={editOnHand}
                    onChange={(e) => setEditOnHand(Math.max(0, Number(e.target.value)))}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-base font-extrabold text-[#000F7F] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Đang giữ chỗ</label>
                  <input
                    type="number"
                    min={0}
                    max={500}
                    value={editReserved}
                    onChange={(e) => setEditReserved(Math.max(0, Number(e.target.value)))}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-base font-bold text-slate-700 tabular-nums"
                  />
                </div>
                <div className="rounded-xl bg-[#FAF8F5] border border-slate-200 px-3.5 py-2 flex flex-col justify-center">
                  <span className="text-[11px] font-bold text-slate-500">Khả dụng bán</span>
                  <span className="font-mono text-xl font-extrabold text-emerald-700 tabular-nums">
                    {Math.max(0, editOnHand - editReserved)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Trạng thái bán</label>
                  <select
                    value={editIsActive ? 'active' : 'hidden'}
                    disabled={
                      editingRow.sourceType === 'daily_custom' &&
                      editingRow.approvalStatus !== 'approved'
                    }
                    onChange={(e) => setEditIsActive(e.target.value === 'active')}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 bg-white font-semibold disabled:opacity-50"
                  >
                    <option value="active">Đang mở bán trên /banh-san</option>
                    <option value="hidden">Tạm ẩn tại chi nhánh này</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Xác nhận tồn kho</label>
                  <select
                    value={editSyncStatus}
                    onChange={(e) =>
                      setEditSyncStatus(e.target.value as 'confirmed' | 'unconfirmed')
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 bg-white font-semibold"
                  >
                    <option value="confirmed">Đã kiểm kho thực tế</option>
                    <option value="unconfirmed">Chưa xác nhận kho</option>
                  </select>
                </div>
              </div>

              {/* Branch-specific version details */}
              <div className="space-y-3 border-t border-slate-100 pt-4">
                <p className="font-extrabold text-[#000F7F]">
                  Thông tin riêng của phiên bản tại {effectiveBranch?.shortName}
                </p>

                {editingRow.sourceType === 'daily_custom' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Tên mẫu bánh *</label>
                      <input
                        type="text"
                        value={editDailyName}
                        onChange={(e) => setEditDailyName(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Giá dự kiến (VND)</label>
                      <input
                        type="number"
                        min={0}
                        step={10000}
                        value={editDailyPriceVnd}
                        disabled={
                          staff.role !== 'central_admin' && editingRow.approvalStatus === 'approved'
                        }
                        onChange={(e) => setEditDailyPriceVnd(Math.max(0, Number(e.target.value)))}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono font-bold tabular-nums disabled:bg-slate-100 disabled:text-slate-500"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-slate-700 mb-1">Mô tả ngắn</label>
                      <input
                        type="text"
                        value={editDailyShortDesc}
                        onChange={(e) => setEditDailyShortDesc(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Phiên bản</label>
                    <input
                      type="text"
                      value={editVariantLabel}
                      onChange={(e) => setEditVariantLabel(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Kích thước</label>
                    <input
                      type="text"
                      value={editSize}
                      onChange={(e) => setEditSize(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Hương vị</label>
                    <input
                      type="text"
                      value={editFlavor}
                      onChange={(e) => setEditFlavor(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Ghi chú phiên bản tại chi nhánh (hiển thị cho khách xem chi nhánh này)
                  </label>
                  <input
                    type="text"
                    value={editBranchNote}
                    onChange={(e) => setEditBranchNote(e.target.value)}
                    placeholder="VD: Bánh ra lò lúc 9h sáng, mặt bánh trang trí dâu tươi và ruy băng hồng"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Lý do điều chỉnh (lưu vào lịch sử tồn kho)
                  </label>
                  <input
                    type="text"
                    value={editReason}
                    onChange={(e) => setEditReason(e.target.value)}
                    placeholder="VD: Kiểm kho ca chiều, cập nhật ảnh thực tế bánh mới ra lò..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>

              {/* Per-item Edit History */}
              <div className="space-y-2.5 border-t border-slate-100 pt-4">
                <p className="font-extrabold text-[#000F7F] flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-[#F0547A]" />
                  <span>Lịch sử chỉnh sửa mẫu bánh này ({editingItemLogs.length})</span>
                </p>
                {editingItemLogs.length === 0 ? (
                  <p className="text-slate-400">Chưa có lịch sử chỉnh sửa nào cho mẫu bánh này.</p>
                ) : (
                  <div className="max-h-44 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 bg-[#FAF8F5]/60">
                    {editingItemLogs.slice(0, 15).map((log) => (
                      <div key={log.id} className="px-3.5 py-2.5 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-700">{log.reason}</span>
                          <span className="font-mono font-bold text-[#000F7F] tabular-nums shrink-0">
                            {log.previousOnHand} → {log.nextOnHand}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 tabular-nums">
                          {log.actorName} · {new Date(log.createdAt).toLocaleString('vi-VN')}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="sticky bottom-0 bg-white border-t border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setEditingRow(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Đóng
              </button>

              <div className="flex flex-wrap items-center gap-2">
                {canDelete && editingRow.inv && (
                  <button
                    type="button"
                    disabled={savingForm}
                    onClick={handleDeleteRow}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-red-300 bg-white text-red-700 text-xs font-bold hover:bg-red-50 disabled:opacity-40"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Xoá khỏi tồn kho</span>
                  </button>
                )}
                {canDaily &&
                  editingRow.sourceType === 'daily_custom' &&
                  (editingRow.approvalStatus === 'draft' || editingRow.approvalStatus === 'rejected') && (
                    <button
                      type="button"
                      disabled={savingForm}
                      onClick={() => handleSaveEdit('pending_approval')}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FFE6EC] text-[#000F7F] text-xs font-extrabold hover:bg-[#F0547A] hover:text-white"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Lưu & Gửi duyệt</span>
                    </button>
                  )}

                <button
                  type="button"
                  disabled={savingForm || !canEditRow(editingRow)}
                  onClick={() => handleSaveEdit()}
                  className="px-5 py-2.5 rounded-xl bg-[#000F7F] text-white text-xs font-bold hover:bg-[#F0547A] transition-colors disabled:opacity-40"
                >
                  {savingForm ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          DRAWER 3: BRANCH INVENTORY ADJUSTMENT HISTORY
         ===================================================================== */}
      {historyOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 flex justify-end"
          onClick={() => setHistoryOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white h-full overflow-y-auto shadow-2xl border-l border-slate-200 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold text-[#000F7F]">
                  Lịch sử điều chỉnh tồn kho
                </h2>
                <p className="text-xs text-slate-500">
                  Nhật ký không thể xóa của chi nhánh {effectiveBranch?.shortName}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 divide-y divide-slate-100">
              {branchLogs.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">
                  Chưa có lượt điều chỉnh tồn kho nào được ghi nhận.
                </p>
              ) : (
                branchLogs.map((log) => (
                  <div key={log.id} className="py-3 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-[#000F7F]">{log.productName}</p>
                      <span className="font-mono font-bold tabular-nums text-slate-700">
                        {log.previousOnHand} → {log.nextOnHand}
                      </span>
                    </div>
                    <p className="text-slate-600">{log.reason}</p>
                    <p className="text-[11px] text-slate-400 tabular-nums">
                      {log.actorName} · {new Date(log.createdAt).toLocaleString('vi-VN')}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          SHARED CAKE CRUSH IMAGE STUDIO MODAL
         ===================================================================== */}
      <CakeCrushImageStudioModal
        open={studioOpen}
        title="Cake Crush Image Studio · Ảnh thực tế chi nhánh"
        subtitle={`Chuẩn hóa ảnh bánh tại quầy ${effectiveBranch?.shortName || ''} — giữ nguyên chiếc bánh thật.`}
        initialImageUrl={studioInitialUrl}
        initialFile={studioInitialFile}
        defaultAspectRatio="1:1"
        defaultBgPreset="cream"
        confirmLabel="Xác nhận & Áp dụng ảnh"
        onClose={() => setStudioOpen(false)}
        onConfirm={handleStudioConfirmed}
      />
    </div>
  );
}
