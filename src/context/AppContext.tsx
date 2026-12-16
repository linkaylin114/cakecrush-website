import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  CartItem,
  HandoffStatus,
  OrderRequest,
  ReviewStatus,
  SalesQuoteRevision,
} from '../types/cake';
import {
  EditorialCollection,
  MomentPhotoItem,
  SiteSocialSettings,
} from '../types/collections';
import {
  AccessoryMasterItem,
  BranchInventoryItem,
  BranchRecord,
  MediaAssetRecord,
  PricingConfigDocument,
  ProductMasterRecord,
  SiteContentDocument,
  TagConfigDocument,
} from '../types/admin';
import {
  DEFAULT_EDITORIAL_COLLECTIONS,
  DEFAULT_MOMENTS_GALLERY,
  DEFAULT_SOCIAL_SETTINGS,
  loadStoredCollections,
  loadStoredMoments,
  loadStoredSocialSettings,
  saveStoredCollections,
  saveStoredMoments,
  saveStoredSocialSettings,
} from '../data/collectionsStore';
import {
  buildOrderRequestRecord,
  CreateOrderRequestInput,
  loadStoredCart,
  loadStoredRequests,
  saveStoredCart,
  saveStoredRequests,
  upsertStoredRequest,
} from '../services/requestStore';
import {
  buildDefaultAccessoriesMaster,
  buildDefaultBranches,
  buildDefaultBranchInventory,
  buildDefaultMediaAssets,
  buildDefaultProductsMaster,
  createOrderRequestInFirestore,
  DEFAULT_PRICING_CONFIG,
  DEFAULT_SITE_CONTENT,
  DEFAULT_TAG_CONFIG,
  subscribePublicCatalog,
  updateReceiptHandoffInFirestore,
} from '../services/firestoreSync';
import {
  BranchInventoryRecord,
  READY_CAKES,
  ReadyCakeItem,
  StoreBranch,
} from '../data/readyCakes';
import { CATEGORIES } from '../data/catalog';
import { getMasterSizePriceVnd } from '../services/pricingAdapter';

interface ToastMessage {
  id: string;
  text: string;
  tone?: 'info' | 'success' | 'error';
}

interface AppContextValue {
  pathname: string;
  search: string;
  navigate: (to: string) => void;
  cart: CartItem[];
  cartCount: number;
  addToCart: (item: CartItem) => void;
  updateCartQty: (id: string, qty: number) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  requests: OrderRequest[];
  submitOrderRequest: (input: CreateOrderRequestInput) => Promise<OrderRequest>;
  getRequestByCode: (code: string) => OrderRequest | undefined;
  updateRequestHandoff: (
    code: string,
    status: HandoffStatus,
    error?: string,
    fallbackHandoff?: OrderRequest['handoff']
  ) => void;
  updateRequestStatus: (
    code: string,
    status: ReviewStatus,
    staffName: string,
    note?: string,
    generateConfirmedCode?: boolean
  ) => void;
  addSalesQuoteRevision: (
    code: string,
    quote: Omit<SalesQuoteRevision, 'revision' | 'quotedAt'>
  ) => void;
  showToast: (text: string, tone?: 'info' | 'success' | 'error') => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  // Shared live Firestore data (synced between Admin Portal & Customer Website)
  branches: BranchRecord[];
  liveStoreBranches: StoreBranch[];
  publishedProducts: ProductMasterRecord[];
  tagConfig: TagConfigDocument;
  branchInventory: BranchInventoryItem[];
  liveReadyCakes: ReadyCakeItem[];
  accessories: AccessoryMasterItem[];
  pricingConfig: PricingConfigDocument;
  siteContent: SiteContentDocument;
  mediaAssets: MediaAssetRecord[];
  collections: EditorialCollection[];
  upsertCollection: (collection: EditorialCollection) => void;
  deleteCollection: (id: string) => void;
  toggleCollectionEnabled: (id: string) => void;
  toggleCollectionAcceptingOrders: (id: string) => void;
  toggleCollectionArchived: (id: string) => void;
  moveCollectionOrder: (id: string, direction: 'up' | 'down') => void;
  reorderCollections: (orderedIds: string[]) => void;
  moments: MomentPhotoItem[];
  upsertMoment: (moment: MomentPhotoItem) => void;
  deleteMoment: (id: string) => void;
  toggleMomentEnabled: (id: string) => void;
  moveMomentOrder: (id: string, direction: 'up' | 'down') => void;
  socialSettings: SiteSocialSettings;
  updateSocialSettings: (next: SiteSocialSettings) => void;
  resetEditorialDefaults: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function parseLocation(): { pathname: string; search: string } {
  if (typeof window === 'undefined') return { pathname: '/', search: '' };
  return {
    pathname: window.location.pathname || '/',
    search: window.location.search || '',
  };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [loc, setLoc] = useState(parseLocation);
  const [cart, setCart] = useState<CartItem[]>(() => loadStoredCart());
  const [requests, setRequests] = useState<OrderRequest[]>(() => loadStoredRequests());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Deduplicate concurrent or repeated submissions sharing the same idempotencyKey
  const inFlightSubmissionsRef = useRef<Map<string, Promise<OrderRequest>>>(new Map());
  const committedSubmissionsRef = useRef<Map<string, OrderRequest>>(new Map());

  // Live shared catalog state (initial defaults ensure zero flash before Firestore responds)
  const [branches, setBranches] = useState<BranchRecord[]>(() => buildDefaultBranches());
  const [publishedProducts, setPublishedProducts] = useState<ProductMasterRecord[]>(() =>
    buildDefaultProductsMaster()
  );
  const [tagConfig, setTagConfig] = useState<TagConfigDocument>(() => DEFAULT_TAG_CONFIG);
  const [branchInventory, setBranchInventory] = useState<BranchInventoryItem[]>(() =>
    buildDefaultBranchInventory()
  );
  const [accessories, setAccessories] = useState<AccessoryMasterItem[]>(() =>
    buildDefaultAccessoriesMaster()
  );
  const [pricingConfig, setPricingConfig] = useState<PricingConfigDocument>(
    () => DEFAULT_PRICING_CONFIG
  );
  const [siteContent, setSiteContent] = useState<SiteContentDocument>(() => DEFAULT_SITE_CONTENT);
  const [mediaAssets, setMediaAssets] = useState<MediaAssetRecord[]>(() =>
    buildDefaultMediaAssets()
  );

  const [collections, setCollections] = useState<EditorialCollection[]>(() =>
    loadStoredCollections()
  );
  const [moments, setMoments] = useState<MomentPhotoItem[]>(() => loadStoredMoments());
  const [socialSettings, setSocialSettings] = useState<SiteSocialSettings>(() =>
    loadStoredSocialSettings()
  );

  // Subscribe to real-time Firestore public data shared with Cake Crush Admin Portal
  useEffect(() => {
    const unsubscribe = subscribePublicCatalog({
      onBranches: (rows) => setBranches(rows),
      onProducts: (rows) => setPublishedProducts(rows),
      onTagConfig: (cfg) => setTagConfig(cfg),
      onInventory: (rows) => setBranchInventory(rows),
      onCollections: (rows) => {
        setCollections(rows);
        saveStoredCollections(rows);
      },
      onAccessories: (rows) => setAccessories(rows),
      onPricingConfig: (cfg) => setPricingConfig(cfg),
      onSiteContent: (content) => {
        setSiteContent(content);
        if (content.socialSettings) {
          setSocialSettings(content.socialSettings);
          saveStoredSocialSettings(content.socialSettings);
        }
        if (content.moments && content.moments.length > 0) {
          setMoments(content.moments);
          saveStoredMoments(content.moments);
        }
      },
      onMedia: (rows) => setMediaAssets(rows),
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setLoc(parseLocation());
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: string) => {
    if (typeof window === 'undefined') return;
    const url = new URL(to, window.location.origin);
    window.history.pushState({}, '', `${url.pathname}${url.search}`);
    setLoc({ pathname: url.pathname, search: url.search });
    setIsSearchOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const showToast = useCallback((text: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToCart = useCallback(
    (item: CartItem) => {
      setCart((prev) => {
        const next = [...prev, item];
        saveStoredCart(next);
        return next;
      });
      showToast(`Đã thêm "${item.title}" vào giỏ yêu cầu.`, 'success');
    },
    [showToast]
  );

  const updateCartQty = useCallback((id: string, qty: number) => {
    setCart((prev) => {
      const next =
        qty <= 0
          ? prev.filter((item) => item.id !== id)
          : prev.map((item) => (item.id === id ? { ...item, qty } : item));
      saveStoredCart(next);
      return next;
    });
  }, []);

  const removeFromCart = useCallback(
    (id: string) => {
      setCart((prev) => {
        const next = prev.filter((item) => item.id !== id);
        saveStoredCart(next);
        return next;
      });
      showToast('Đã xóa sản phẩm khỏi giỏ yêu cầu.');
    },
    [showToast]
  );

  const clearCart = useCallback(() => {
    setCart([]);
    saveStoredCart([]);
  }, []);

  const submitOrderRequest = useCallback(
    async (input: CreateOrderRequestInput): Promise<OrderRequest> => {
      const normalizedKey = input.idempotencyKey.trim();

      // 1. If this exact logical request already succeeded in this session, return it without duplicate write
      const alreadyCommitted = committedSubmissionsRef.current.get(normalizedKey);
      if (alreadyCommitted) {
        return alreadyCommitted;
      }

      // 2. If a submission with this idempotencyKey is already in flight, coalesce onto the same promise
      const existingInFlight = inFlightSubmissionsRef.current.get(normalizedKey);
      if (existingInFlight) {
        return existingInFlight;
      }

      // 3. Build record purely in memory (DO NOT mutate localStorage or clearCart before Firestore confirms)
      const candidate = buildOrderRequestRecord({
        ...input,
        idempotencyKey: normalizedKey,
      });

      const submissionPromise = (async () => {
        // Persist atomically to Firestore (orderRequests + orderRequestReceipts; never auto-confirms or deducts inventory)
        const { record: persisted } = await createOrderRequestInFirestore(candidate, branches);

        // Firestore confirmed persistence -> now safe to cache locally & clear cart
        committedSubmissionsRef.current.set(persisted.idempotencyKey, persisted);
        setRequests((prev) => upsertStoredRequest(prev, persisted));
        if (input.requestType !== 'event_consultation') {
          clearCart();
        }
        return persisted;
      })().finally(() => {
        inFlightSubmissionsRef.current.delete(normalizedKey);
      });

      inFlightSubmissionsRef.current.set(normalizedKey, submissionPromise);
      return submissionPromise;
    },
    [clearCart, branches]
  );

  const getRequestByCode = useCallback(
    (code: string) => {
      const normalized = code.trim().toUpperCase();
      return requests.find((r) => r.requestCode.toUpperCase() === normalized);
    },
    [requests]
  );

  const updateRequestHandoff = useCallback(
    (
      code: string,
      status: HandoffStatus,
      error?: string,
      fallbackHandoff?: OrderRequest['handoff']
    ) => {
      const nowIso = new Date().toISOString();
      let nextHandoff: OrderRequest['handoff'] | undefined;
      setRequests((prev) => {
        let matched = false;
        const next = prev.map((r) => {
          if (r.requestCode !== code) return r;
          matched = true;
          nextHandoff = {
            ...r.handoff,
            handoffStatus: status,
            lastAttemptAt: nowIso,
            error,
          };
          return {
            ...r,
            handoff: nextHandoff,
          };
        });
        if (matched) {
          saveStoredRequests(next);
          return next;
        }
        return prev;
      });

      const handoffToSync =
        nextHandoff ??
        (fallbackHandoff
          ? {
              ...fallbackHandoff,
              handoffStatus: status,
              lastAttemptAt: nowIso,
              error,
            }
          : undefined);

      if (handoffToSync) {
        void updateReceiptHandoffInFirestore(code, handoffToSync);
      }
    },
    []
  );

  const updateRequestStatus = useCallback(
    (
      code: string,
      status: ReviewStatus,
      staffName: string,
      note?: string,
      generateConfirmedCode?: boolean
    ) => {
      const nowIso = new Date().toISOString();
      setRequests((prev) => {
        const next = prev.map((r) => {
          if (r.requestCode !== code) return r;
          const confirmedOrderCode =
            generateConfirmedCode && !r.confirmedOrderCode
              ? `ORD-${r.requestCode.replace(/^CC-/, '')}`
              : r.confirmedOrderCode;

          const updatedQuoteHistory =
            status === 'confirmed_by_sales' && r.quoteHistory.length > 0
              ? r.quoteHistory.map((q, idx) =>
                  idx === r.quoteHistory.length - 1
                    ? { ...q, customerAcknowledgedAt: nowIso }
                    : q
                )
              : r.quoteHistory;

          return {
            ...r,
            reviewStatus: status,
            assignedSaleName: r.assignedSaleName || staffName,
            confirmedOrderCode,
            quoteHistory: updatedQuoteHistory,
            statusHistory: [
              ...r.statusHistory,
              { status, at: nowIso, by: staffName, note },
            ],
          };
        });
        saveStoredRequests(next);
        return next;
      });
    },
    []
  );

  const addSalesQuoteRevision = useCallback(
    (code: string, quote: Omit<SalesQuoteRevision, 'revision' | 'quotedAt'>) => {
      const nowIso = new Date().toISOString();
      setRequests((prev) => {
        const next = prev.map((r) => {
          if (r.requestCode !== code) return r;
          const revision: SalesQuoteRevision = {
            ...quote,
            revision: r.quoteHistory.length + 1,
            quotedAt: nowIso,
          };
          const nextStatus: ReviewStatus =
            r.reviewStatus === 'awaiting_sales_review'
              ? 'awaiting_customer_confirmation'
              : r.reviewStatus;

          return {
            ...r,
            assignedSaleName: r.assignedSaleName || quote.quotedBy,
            reviewStatus: nextStatus,
            quoteHistory: [...r.quoteHistory, revision],
            statusHistory: [
              ...r.statusHistory,
              {
                status: nextStatus,
                at: nowIso,
                by: quote.quotedBy,
                note: `Cập nhật báo giá lần ${revision.revision}: ${new Intl.NumberFormat('vi-VN').format(revision.finalPriceVnd)}đ`,
              },
            ],
          };
        });
        saveStoredRequests(next);
        return next;
      });
    },
    []
  );

  // Derive StoreBranch[] from active Firestore branches
  const liveStoreBranches = useMemo<StoreBranch[]>(() => {
    return branches
      .filter((b) => b.active)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((b) => ({
        id: b.id,
        shortName: b.shortName,
        address: b.address,
        area: b.district || 'Đà Nẵng',
        hours: b.hours || '08:00 – 21:30',
        pickupNote: 'Nhận bánh nhanh tại quầy hoặc giao nội thành trong 30–45 phút.',
      }));
  }, [branches]);

  // Derive live ReadyCakeItem[] synchronized with Firestore branchInventory + publishedProducts
  const liveReadyCakes = useMemo<ReadyCakeItem[]>(() => {
    const invMap = new Map<string, BranchInventoryItem>();
    for (const item of branchInventory) {
      invMap.set(`${item.productId}__${item.branchId}`, item);
    }

    const activeBranchIdSet = new Set(liveStoreBranches.map((b) => b.id));

    const toInventoryRecord = (inv: BranchInventoryItem): BranchInventoryRecord => {
      const available = Math.max(0, inv.onHandQty - inv.reservedQty);
      const extraMeta = {
        branchImage: inv.customImageUrl || undefined,
        branchNote: inv.branchNote || undefined,
        branchVariantLabel: inv.selectedVariantLabel || undefined,
        branchSize: inv.selectedSize || undefined,
        branchFlavor: inv.selectedFlavor || undefined,
        branchUpdatedAt: inv.updatedAt || undefined,
      };
      if (inv.syncStatus === 'unconfirmed') {
        return { status: 'unconfirmed', ...extraMeta };
      }
      if (!inv.isActive || available <= 0) {
        return { status: 'out_of_stock', ...extraMeta };
      }
      return { status: 'in_stock', quantity: available, ...extraMeta };
    };

    const toBranchMap = (
      productId: string,
      fallback: Record<string, BranchInventoryRecord>
    ): Record<string, BranchInventoryRecord> => {
      const result: Record<string, BranchInventoryRecord> = {};
      for (const b of liveStoreBranches) {
        const inv = invMap.get(`${productId}__${b.id}`);
        if (inv) {
          result[b.id] = toInventoryRecord(inv);
        } else if (fallback[b.id]) {
          result[b.id] = fallback[b.id];
        }
      }
      return result;
    };

    const baseList: ReadyCakeItem[] = READY_CAKES.map((cake) => ({
      ...cake,
      inventoryByBranch: toBranchMap(cake.id, cake.inventoryByBranch),
    }));

    const existingIds = new Set(baseList.map((c) => c.id));
    const catNameMap = new Map(CATEGORIES.map((c) => [c.id, c.name]));
    const productById = new Map(publishedProducts.map((p) => [p.id, p]));

    // Include any new Admin-created published products flagged for Ready Cakes
    for (const prod of publishedProducts) {
      if (
        prod.status === 'published' &&
        prod.readyCakeMeta?.enabledForReadyCakes &&
        !prod.readyCakeMeta.readyCakeId &&
        !existingIds.has(prod.id)
      ) {
        existingIds.add(prod.id);
        baseList.push({
          id: prod.id,
          masterProductId: prod.id,
          categoryId: prod.categoryId,
          categoryLabel: catNameMap.get(prod.categoryId) || prod.categoryId,
          name: prod.name,
          size: prod.readyCakeMeta.readySizeLabel || prod.variants[0]?.fixedSizes?.[0]?.size || '16',
          flavor: prod.readyCakeMeta.readyFlavorNote || prod.flavors?.[0] || 'Vani sữa tươi',
          variantLabel: prod.readyCakeMeta.readyServingsLabel || prod.variants[0]?.label || 'Ổ tròn',
          description: prod.shortDescription || prod.description,
          priceVnd:
            prod.readyCakeMeta.readyPriceVnd ||
            prod.variants[0]?.fixedSizes?.[0]?.priceVnd ||
            250000,
          image: prod.photos[0] || '/assets/aistudio/image_d2b4ca1b.png',
          allowQuickWriting: Boolean(prod.allowWriting),
          attributes: {
            flavors: prod.tags?.flavors,
            sweetness: prod.tags?.sweetness,
            servingRange: prod.tags?.servingRange,
            cakeType: catNameMap.get(prod.categoryId) || prod.categoryId,
            occasions: prod.tags?.occasions,
            textures: prod.tags?.textures,
            format: prod.tags?.format,
            tasteProfiles: prod.tags?.tasteProfiles,
          },
          inventoryByBranch: toBranchMap(prod.id, {}),
        });
      }
    }

    // Group remaining Firestore branchInventory entries (Mode A Master-linked SKUs & Mode B Approved Daily Cakes)
    const extraGroups = new Map<string, BranchInventoryItem[]>();
    for (const inv of branchInventory) {
      if (existingIds.has(inv.productId)) continue;
      if (!activeBranchIdSet.has(inv.branchId)) continue;
      // Daily custom cakes MUST be explicitly approved before appearing publicly
      if (inv.sourceType === 'daily_custom' && inv.approvalStatus !== 'approved') {
        continue;
      }
      const list = extraGroups.get(inv.productId) || [];
      list.push(inv);
      extraGroups.set(inv.productId, list);
    }

    for (const [productId, items] of extraGroups.entries()) {
      const rep = items[0];
      if (!rep) continue;

      const branchMap: Record<string, BranchInventoryRecord> = {};
      for (const inv of items) {
        branchMap[inv.branchId] = toInventoryRecord(inv);
      }

      if (rep.sourceType === 'daily_custom') {
        const catId = rep.dailyCategoryId || 'FRESH_CREAM';
        const catLabel = catNameMap.get(catId) || 'Bánh mới trong ngày';
        baseList.push({
          id: productId,
          categoryId: catId,
          categoryLabel: catLabel,
          name: rep.dailyCakeName || 'Bánh mới trong ngày',
          size: rep.selectedSize || '16',
          flavor: rep.selectedFlavor || 'Kem sữa tươi',
          variantLabel: rep.selectedVariantLabel || 'Mẫu mới trong ngày',
          description:
            rep.dailyShortDescription ||
            rep.branchNote ||
            'Mẫu bánh tươi hoàn thiện trong ngày tại chi nhánh.',
          priceVnd: rep.dailyEstimatedPriceVnd || rep.overridePriceVnd || 200000,
          image: rep.customImageUrl || '/assets/aistudio/image_d2b4ca1b.png',
          allowQuickWriting: rep.allowQuickWriting ?? true,
          isDailyBranchCake: true,
          attributes: {
            flavors: rep.dailyTags?.flavors,
            sweetness: rep.dailyTags?.sweetness,
            servingRange: rep.dailyTags?.servingRange,
            cakeType: catLabel,
            occasions: rep.dailyTags?.occasions,
            textures: rep.dailyTags?.textures,
            format: rep.dailyTags?.format,
            tasteProfiles: rep.dailyTags?.tasteProfiles,
          },
          inventoryByBranch: branchMap,
        });
      } else {
        const master =
          (rep.masterProductId ? productById.get(rep.masterProductId) : undefined) ||
          productById.get(productId);
        const catId = master?.categoryId || 'FRESH_CREAM';
        const catLabel = catNameMap.get(catId) || catId;
        const firstCustomPhoto = items.find((i) => i.customImageUrl)?.customImageUrl;

        baseList.push({
          id: productId,
          masterProductId: master?.id || rep.masterProductId,
          categoryId: catId,
          categoryLabel: catLabel,
          name:
            master?.name ||
            rep.dailyCakeName ||
            (rep.selectedVariantLabel ? `Bánh có sẵn (${rep.selectedVariantLabel})` : 'Bánh có sẵn hôm nay'),
          size: rep.selectedSize || master?.variants?.[0]?.fixedSizes?.[0]?.size || '16',
          flavor: rep.selectedFlavor || master?.flavors?.[0] || 'Vani sữa tươi',
          variantLabel: rep.selectedVariantLabel || master?.variants?.[0]?.label || 'Ổ tròn',
          description:
            master?.shortDescription ||
            master?.description ||
            rep.branchNote ||
            'Bánh tươi có sẵn trong ngày tại cửa hàng.',
          priceVnd:
            rep.overridePriceVnd ||
            (master &&
              getMasterSizePriceVnd(master, {
                variantId: rep.selectedVariantId,
                variantLabel: rep.selectedVariantLabel,
                size: rep.selectedSize,
              })) ||
            master?.readyCakeMeta?.readyPriceVnd ||
            master?.variants?.[0]?.fixedSizes?.[0]?.priceVnd ||
            250000,
          // Default to Product Master image for multi-branch grid; single-branch view prioritizes branchImage
          image: master?.photos?.[0] || firstCustomPhoto || '/assets/aistudio/image_d2b4ca1b.png',
          allowQuickWriting: rep.allowQuickWriting ?? Boolean(master?.allowWriting ?? true),
          attributes: {
            flavors: master?.tags?.flavors,
            sweetness: master?.tags?.sweetness,
            servingRange: master?.tags?.servingRange,
            cakeType: catLabel,
            occasions: master?.tags?.occasions,
            textures: master?.tags?.textures,
            format: master?.tags?.format,
            tasteProfiles: master?.tags?.tasteProfiles,
          },
          inventoryByBranch: branchMap,
        });
      }
    }

    return baseList;
  }, [branchInventory, liveStoreBranches, publishedProducts]);

  const upsertCollection = useCallback((collection: EditorialCollection) => {
    setCollections((prev) => {
      const exists = prev.some((c) => c.id === collection.id);
      const next = exists
        ? prev.map((c) => (c.id === collection.id ? collection : c))
        : [...prev, collection];
      const normalized = [...next]
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((item, idx) => ({ ...item, sortOrder: idx + 1 }));
      saveStoredCollections(normalized);
      return normalized;
    });
  }, []);

  const deleteCollection = useCallback((id: string) => {
    setCollections((prev) => {
      const next = prev
        .filter((c) => c.id !== id)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((item, idx) => ({ ...item, sortOrder: idx + 1 }));
      saveStoredCollections(next);
      return next;
    });
  }, []);

  const toggleCollectionEnabled = useCallback((id: string) => {
    setCollections((prev) => {
      const next = prev.map((c) => (c.id === id ? { ...c, enabled: !c.enabled } : c));
      saveStoredCollections(next);
      return next;
    });
  }, []);

  const toggleCollectionAcceptingOrders = useCallback((id: string) => {
    setCollections((prev) => {
      const next: EditorialCollection[] = prev.map((c) => {
        if (c.id !== id) return c;
        const nextAccepting = !c.acceptingOrders;
        const nextStatus: EditorialCollection['status'] = nextAccepting ? 'active' : 'archived';
        return {
          ...c,
          acceptingOrders: nextAccepting,
          status: nextStatus,
        };
      });
      saveStoredCollections(next);
      return next;
    });
  }, []);

  const toggleCollectionArchived = useCallback(
    (id: string) => {
      toggleCollectionAcceptingOrders(id);
    },
    [toggleCollectionAcceptingOrders]
  );

  const moveCollectionOrder = useCallback((id: string, direction: 'up' | 'down') => {
    setCollections((prev) => {
      const sorted = [...prev].sort((a, b) => a.sortOrder - b.sortOrder);
      const idx = sorted.findIndex((c) => c.id === id);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= sorted.length) return prev;
      const copy = [...sorted];
      const [moved] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, moved);
      const normalized = copy.map((item, i) => ({ ...item, sortOrder: i + 1 }));
      saveStoredCollections(normalized);
      return normalized;
    });
  }, []);

  const reorderCollections = useCallback((orderedIds: string[]) => {
    setCollections((prev) => {
      const byId = new Map(prev.map((c) => [c.id, c]));
      const ordered: EditorialCollection[] = [];
      for (const id of orderedIds) {
        const found = byId.get(id);
        if (found) {
          ordered.push(found);
          byId.delete(id);
        }
      }
      for (const leftover of [...byId.values()].sort((a, b) => a.sortOrder - b.sortOrder)) {
        ordered.push(leftover);
      }
      const normalized = ordered.map((item, i) => ({ ...item, sortOrder: i + 1 }));
      saveStoredCollections(normalized);
      return normalized;
    });
  }, []);

  const upsertMoment = useCallback((moment: MomentPhotoItem) => {
    setMoments((prev) => {
      const exists = prev.some((m) => m.id === moment.id);
      const next = exists
        ? prev.map((m) => (m.id === moment.id ? moment : m))
        : [...prev, moment];
      const normalized = [...next]
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((item, idx) => ({ ...item, sortOrder: idx + 1 }));
      saveStoredMoments(normalized);
      return normalized;
    });
  }, []);

  const deleteMoment = useCallback((id: string) => {
    setMoments((prev) => {
      const next = prev
        .filter((m) => m.id !== id)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((item, idx) => ({ ...item, sortOrder: idx + 1 }));
      saveStoredMoments(next);
      return next;
    });
  }, []);

  const toggleMomentEnabled = useCallback((id: string) => {
    setMoments((prev) => {
      const next = prev.map((m) => (m.id === id ? { ...m, enabled: !m.enabled } : m));
      saveStoredMoments(next);
      return next;
    });
  }, []);

  const moveMomentOrder = useCallback((id: string, direction: 'up' | 'down') => {
    setMoments((prev) => {
      const sorted = [...prev].sort((a, b) => a.sortOrder - b.sortOrder);
      const idx = sorted.findIndex((m) => m.id === id);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= sorted.length) return prev;
      const copy = [...sorted];
      const [moved] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, moved);
      const normalized = copy.map((item, i) => ({ ...item, sortOrder: i + 1 }));
      saveStoredMoments(normalized);
      return normalized;
    });
  }, []);

  const updateSocialSettings = useCallback((next: SiteSocialSettings) => {
    setSocialSettings(next);
    saveStoredSocialSettings(next);
  }, []);

  const resetEditorialDefaults = useCallback(() => {
    setCollections(DEFAULT_EDITORIAL_COLLECTIONS);
    setMoments(DEFAULT_MOMENTS_GALLERY);
    setSocialSettings(DEFAULT_SOCIAL_SETTINGS);
    saveStoredCollections(DEFAULT_EDITORIAL_COLLECTIONS);
    saveStoredMoments(DEFAULT_MOMENTS_GALLERY);
    saveStoredSocialSettings(DEFAULT_SOCIAL_SETTINGS);
  }, []);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.qty, 0), [cart]);

  const value = useMemo<AppContextValue>(
    () => ({
      pathname: loc.pathname,
      search: loc.search,
      navigate,
      cart,
      cartCount,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      requests,
      submitOrderRequest,
      getRequestByCode,
      updateRequestHandoff,
      updateRequestStatus,
      addSalesQuoteRevision,
      showToast,
      toasts,
      dismissToast,
      isSearchOpen,
      setIsSearchOpen,
      branches,
      liveStoreBranches,
      publishedProducts,
      tagConfig,
      branchInventory,
      liveReadyCakes,
      accessories,
      pricingConfig,
      siteContent,
      mediaAssets,
      collections,
      upsertCollection,
      deleteCollection,
      toggleCollectionEnabled,
      toggleCollectionAcceptingOrders,
      toggleCollectionArchived,
      moveCollectionOrder,
      reorderCollections,
      moments,
      upsertMoment,
      deleteMoment,
      toggleMomentEnabled,
      moveMomentOrder,
      socialSettings,
      updateSocialSettings,
      resetEditorialDefaults,
    }),
    [
      loc.pathname,
      loc.search,
      navigate,
      cart,
      cartCount,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      requests,
      submitOrderRequest,
      getRequestByCode,
      updateRequestHandoff,
      updateRequestStatus,
      addSalesQuoteRevision,
      showToast,
      toasts,
      dismissToast,
      isSearchOpen,
      branches,
      liveStoreBranches,
      publishedProducts,
      tagConfig,
      branchInventory,
      liveReadyCakes,
      accessories,
      pricingConfig,
      siteContent,
      mediaAssets,
      collections,
      upsertCollection,
      deleteCollection,
      toggleCollectionEnabled,
      toggleCollectionAcceptingOrders,
      toggleCollectionArchived,
      moveCollectionOrder,
      reorderCollections,
      moments,
      upsertMoment,
      deleteMoment,
      toggleMomentEnabled,
      moveMomentOrder,
      socialSettings,
      updateSocialSettings,
      resetEditorialDefaults,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
