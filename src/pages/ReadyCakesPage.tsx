import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronDown,
  Clock,
  MapPin,
  RotateCcw,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PRICE_VERSION } from '../data/masterPricing';
import {
  buildReadyCakeFilterFacets,
  CAKE_FORMAT_LABELS,
  CakeBranchAvailabilitySummary,
  getBranchById,
  getCakeAvailabilityForBranches,
  READY_CAKES,
  ReadyCakeItem,
  SERVING_RANGE_LABELS,
  STORE_BRANCHES,
  SWEETNESS_LABELS,
} from '../data/readyCakes';
import { formatVnd } from '../services/pricingAdapter';
import { CakeCutoutStage, getCakeStageMeta, StageTone } from '../components/CakeCutoutStage';
import {
  BlockRibbonDivider,
  CakeCrushSticker,
  EDITORIAL_EASE,
  EditorialReveal,
  ScallopLip,
  SquiggleDivider,
  WashiTape,
} from '../components/EditorialMotion';
import {
  BudgetControl,
  createInitialFilterState,
  DesktopAdvancedFilterDrawer,
  MobileFilterBottomSheet,
  ReadyCakeFilterState,
  ReadyCakeSortOption,
  toggleValueInArray,
} from '../components/ReadyCakeFilterPanel';
import { CakeAccessoriesSection } from '../components/CakeAccessoriesSection';
import {
  buildSelectedExtraAccessories,
  calculateAccessoriesTotalVnd,
  isBentoAccessoryKit,
} from '../data/accessories';

const ALL_BRANCH_IDS = STORE_BRANCHES.map((b) => b.id);

const READY_CARD_TONES: StageTone[] = ['blush', 'cream', 'powder'];

const STARRY_NAVY_HERO_STYLE: React.CSSProperties = {
  backgroundColor: '#000F7F',
  backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="0 0 56 56"><path d="M14 6 L15.8 11.4 L21.4 11.4 L16.9 14.7 L18.6 20.1 L14 16.8 L9.4 20.1 L11.1 14.7 L6.6 11.4 L12.2 11.4 Z" fill="#D6F000" opacity="0.22"/><circle cx="42" cy="18" r="2" fill="#FFE6EC" opacity="0.28"/><path d="M40 38 L41.4 42.2 L45.8 42.2 L42.2 44.8 L43.6 49 L40 46.4 L36.4 49 L37.8 44.8 L34.2 42.2 L38.6 42.2 Z" fill="#F0547A" opacity="0.28"/></svg>'
  )}")`,
  backgroundSize: '56px 56px',
};

const READY_PICKUP_SLOTS = [
  'Ghé lấy trong 30 phút tới',
  '10:00 – 11:30',
  '11:30 – 13:30',
  '14:00 – 16:00',
  '16:00 – 18:00',
  '18:00 – 20:30',
];

const READY_DELIVERY_SLOTS = [
  'Giao nhanh trong 30–45 phút',
  '10:00 – 11:30',
  '11:30 – 13:30',
  '14:00 – 16:00',
  '16:00 – 18:00',
  '18:00 – 20:30',
];

type DesktopPopoverKey = 'sweetness' | 'servings' | 'budget' | null;

interface ActiveChip {
  id: string;
  label: string;
  onRemove: () => void;
}

interface EvaluatedCake {
  cake: ReadyCakeItem;
  availability: CakeBranchAvailabilitySummary;
  relevanceScore: number;
}

interface ClosestMatchSuggestion {
  cake: ReadyCakeItem;
  availability: CakeBranchAvailabilitySummary;
  matchedLabels: string[];
  score: number;
  fromOtherBranches: boolean;
}

export function ReadyCakesPage() {
  const { search, navigate, addToCart, cart, liveReadyCakes, liveStoreBranches } = useApp();
  const activeBranches = liveStoreBranches.length > 0 ? liveStoreBranches : STORE_BRANCHES;
  const activeBranchIds = useMemo(() => activeBranches.map((b) => b.id), [activeBranches]);
  const facets = useMemo(() => buildReadyCakeFilterFacets(liveReadyCakes), [liveReadyCakes]);

  const initialBranchIdsFromQuery = useMemo(() => {
    const params = new URLSearchParams(search);
    const branchParam = params.get('branch');
    if (!branchParam) return [];
    const parsed = branchParam
      .split(',')
      .map((id) => id.trim())
      .filter((id) => Boolean(getBranchById(id)));
    return Array.from(new Set(parsed));
  }, [search]);

  const [filters, setFilters] = useState<ReadyCakeFilterState>(() =>
    createInitialFilterState(initialBranchIdsFromQuery, facets)
  );
  const [sortBy, setSortBy] = useState<ReadyCakeSortOption>('relevance');

  const [openPopover, setOpenPopover] = useState<DesktopPopoverKey>(null);
  const [advancedDrawerOpen, setAdvancedDrawerOpen] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const heroRef = useRef<HTMLElement | null>(null);
  const popoverContainerRef = useRef<HTMLDivElement | null>(null);

  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroStickerFloatY = useTransform(
    heroScrollProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [0, -24]
  );
  const heroStickerDriftY = useTransform(
    heroScrollProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [0, 18]
  );

  // Detail & Quick-Reserve Modal State
  const [inspectingCake, setInspectingCake] = useState<ReadyCakeItem | null>(null);
  const [reserveBranchId, setReserveBranchId] = useState<string>('');
  const [reserveFulfillment, setReserveFulfillment] = useState<'pickup' | 'delivery'>('delivery');
  const [reserveTimeSlot, setReserveTimeSlot] = useState<string>(READY_DELIVERY_SLOTS[0]);
  const [writingText, setWritingText] = useState('');
  const [reserveNote, setReserveNote] = useState('');
  const [reserveQty, setReserveQty] = useState(1);
  const [includedCandleChoice, setIncludedCandleChoice] = useState<'stick' | 'number'>('stick');
  const [includedCandleNumbers, setIncludedCandleNumbers] = useState('');
  const [extraNumberDigits, setExtraNumberDigits] = useState<string[]>([]);
  const [extraItemQuantities, setExtraItemQuantities] = useState<Record<string, number>>({});
  const [addedFeedback, setAddedFeedback] = useState<string | null>(null);

  // Sync URL ?branch= param when navigated from store links
  useEffect(() => {
    setFilters((prev) => ({
      ...prev,
      selectedBranchIds: initialBranchIdsFromQuery,
    }));
  }, [initialBranchIdsFromQuery]);

  // Close desktop filter popovers on outside click or Escape
  useEffect(() => {
    if (!openPopover) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        popoverContainerRef.current &&
        !popoverContainerRef.current.contains(event.target as Node)
      ) {
        setOpenPopover(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenPopover(null);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openPopover]);

  useEffect(() => {
    if (!addedFeedback) return;
    const timer = window.setTimeout(() => setAddedFeedback(null), 3500);
    return () => window.clearTimeout(timer);
  }, [addedFeedback]);

  // Effective branch list: empty selectedBranchIds means all active stores
  const isAllBranchesMode = filters.selectedBranchIds.length === 0;
  const effectiveBranchIds = useMemo(
    () => (filters.selectedBranchIds.length === 0 ? activeBranchIds : filters.selectedBranchIds),
    [filters.selectedBranchIds, activeBranchIds]
  );

  // Per-branch confirmed available model count (strictly from live Firestore inventory)
  const branchStatsMap = useMemo(() => {
    const map: Record<string, { confirmedModels: number; unconfirmedModels: number }> = {};
    for (const branch of activeBranches) {
      let confirmedModels = 0;
      let unconfirmedModels = 0;
      for (const cake of liveReadyCakes) {
        const inv = cake.inventoryByBranch[branch.id];
        if (!inv) continue;
        if (inv.status === 'in_stock' && (inv.quantity ?? 0) > 0) {
          confirmedModels += 1;
        } else if (inv.status === 'unconfirmed') {
          unconfirmedModels += 1;
        }
      }
      map[branch.id] = { confirmedModels, unconfirmedModels };
    }
    return map;
  }, [activeBranches, liveReadyCakes]);

  const handleToggleBranch = (branchId: string) => {
    setFilters((prev) => {
      const exists = prev.selectedBranchIds.includes(branchId);
      let next: string[];
      if (exists) {
        next = prev.selectedBranchIds.filter((id) => id !== branchId);
      } else {
        next = [...prev.selectedBranchIds, branchId];
        if (next.length === activeBranches.length) {
          next = [];
        }
      }
      return { ...prev, selectedBranchIds: next };
    });
  };

  const handleSelectAllBranches = () => {
    setFilters((prev) => ({ ...prev, selectedBranchIds: [] }));
  };

  const isBudgetModified =
    filters.budgetMin > facets.minPriceVnd || filters.budgetMax < facets.maxPriceVnd;

  const advancedFilterCount =
    filters.cakeTypes.length +
    filters.occasions.length +
    filters.textures.length +
    filters.formats.length +
    filters.tasteProfiles.length;

  const clearAdvancedFilters = () => {
    setFilters((prev) => ({
      ...prev,
      cakeTypes: [],
      occasions: [],
      textures: [],
      formats: [],
      tasteProfiles: [],
    }));
  };

  const clearAllFilters = () => {
    setFilters(createInitialFilterState([], facets));
    setOpenPopover(null);
  };

  // Evaluate filter matches (OR within each group, AND across groups)
  const filteredResults = useMemo<EvaluatedCake[]>(() => {
    const q = filters.keyword.trim().toLowerCase();
    const list: EvaluatedCake[] = [];

    for (const cake of liveReadyCakes) {
      const availability = getCakeAvailabilityForBranches(cake, effectiveBranchIds);
      // Only show cakes with displayable inventory info (in_stock or unconfirmed) in selected branches
      if (!availability.isDisplayable) continue;

      const attr = cake.attributes;

      // Primary: Flavors (OR)
      if (filters.flavors.length > 0) {
        const cakeFlavors = attr.flavors ?? [];
        if (!filters.flavors.some((f) => cakeFlavors.includes(f))) continue;
      }

      // Primary: Sweetness (OR)
      if (filters.sweetness.length > 0) {
        if (!attr.sweetness || !filters.sweetness.includes(attr.sweetness)) continue;
      }

      // Primary: Serving Range (OR)
      if (filters.servingRanges.length > 0) {
        if (!attr.servingRange || !filters.servingRanges.includes(attr.servingRange)) continue;
      }

      // Primary: Budget range
      if (cake.priceVnd < filters.budgetMin || cake.priceVnd > filters.budgetMax) {
        continue;
      }

      // Advanced: Cake Type (OR)
      if (filters.cakeTypes.length > 0) {
        if (!attr.cakeType || !filters.cakeTypes.includes(attr.cakeType)) continue;
      }

      // Advanced: Occasions (OR)
      if (filters.occasions.length > 0) {
        const cakeOccasions = attr.occasions ?? [];
        if (!filters.occasions.some((o) => cakeOccasions.includes(o))) continue;
      }

      // Advanced: Textures (OR)
      if (filters.textures.length > 0) {
        const cakeTextures = attr.textures ?? [];
        if (!filters.textures.some((t) => cakeTextures.includes(t))) continue;
      }

      // Advanced: Format (OR)
      if (filters.formats.length > 0) {
        if (!attr.format || !filters.formats.includes(attr.format)) continue;
      }

      // Advanced: Taste Profiles (OR)
      if (filters.tasteProfiles.length > 0) {
        const cakeProfiles = attr.tasteProfiles ?? [];
        if (!filters.tasteProfiles.some((p) => cakeProfiles.includes(p))) continue;
      }

      // Keyword search
      if (q) {
        const hay = [
          cake.name,
          cake.categoryLabel,
          cake.flavor,
          cake.description,
          attr.cakeType ?? '',
          ...(attr.flavors ?? []),
          ...(attr.occasions ?? []),
          ...(attr.tasteProfiles ?? []),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) continue;
      }

      // Relevance score: prioritize confirmed stock over unconfirmed, and more matching multi-select attributes
      let relevanceScore = availability.inStockBranches.length > 0 ? 100 : 20;
      relevanceScore += availability.inStockBranches.length * 6;
      if (filters.flavors.length > 0 && attr.flavors) {
        relevanceScore += filters.flavors.filter((f) => attr.flavors!.includes(f)).length * 10;
      }
      if (filters.occasions.length > 0 && attr.occasions) {
        relevanceScore += filters.occasions.filter((o) => attr.occasions!.includes(o)).length * 5;
      }
      if (filters.textures.length > 0 && attr.textures) {
        relevanceScore += filters.textures.filter((t) => attr.textures!.includes(t)).length * 5;
      }
      if (filters.tasteProfiles.length > 0 && attr.tasteProfiles) {
        relevanceScore += filters.tasteProfiles.filter((p) => attr.tasteProfiles!.includes(p)).length * 5;
      }

      list.push({ cake, availability, relevanceScore });
    }

    return list.sort((a, b) => {
      if (sortBy === 'price_asc') {
        return a.cake.priceVnd - b.cake.priceVnd || b.relevanceScore - a.relevanceScore;
      }
      if (sortBy === 'price_desc') {
        return b.cake.priceVnd - a.cake.priceVnd || b.relevanceScore - a.relevanceScore;
      }
      return b.relevanceScore - a.relevanceScore;
    });
  }, [effectiveBranchIds, filters, sortBy, liveReadyCakes]);

  // Smart closest-match fallback when 0 cakes match all combined criteria
  const closestSuggestions = useMemo<ClosestMatchSuggestion[]>(() => {
    if (filteredResults.length > 0) return [];

    const scored: ClosestMatchSuggestion[] = [];

    for (const cake of liveReadyCakes) {
      const selectedAvail = getCakeAvailabilityForBranches(cake, effectiveBranchIds);
      const allAvail = getCakeAvailabilityForBranches(cake, activeBranchIds);
      if (!allAvail.isDisplayable) continue;

      const fromOtherBranches = !selectedAvail.isDisplayable;
      const availability = fromOtherBranches ? allAvail : selectedAvail;
      const attr = cake.attributes;

      let score = fromOtherBranches ? 1 : 4;
      const matchedLabels: string[] = [];

      if (availability.inStockBranches.length > 0) score += 2;

      if (filters.flavors.length > 0 && attr.flavors?.some((f) => filters.flavors.includes(f))) {
        score += 4;
        matchedLabels.push('Hương vị');
      }
      if (filters.sweetness.length > 0 && attr.sweetness && filters.sweetness.includes(attr.sweetness)) {
        score += 3;
        matchedLabels.push('Độ ngọt');
      }
      if (
        filters.servingRanges.length > 0 &&
        attr.servingRange &&
        filters.servingRanges.includes(attr.servingRange)
      ) {
        score += 3;
        matchedLabels.push('Số người ăn');
      }
      if (
        isBudgetModified &&
        cake.priceVnd >= filters.budgetMin &&
        cake.priceVnd <= filters.budgetMax
      ) {
        score += 3;
        matchedLabels.push('Ngân sách');
      }
      if (filters.cakeTypes.length > 0 && attr.cakeType && filters.cakeTypes.includes(attr.cakeType)) {
        score += 2;
        matchedLabels.push('Loại bánh');
      }
      if (filters.occasions.length > 0 && attr.occasions?.some((o) => filters.occasions.includes(o))) {
        score += 2;
        matchedLabels.push('Dịp sử dụng');
      }
      if (filters.textures.length > 0 && attr.textures?.some((t) => filters.textures.includes(t))) {
        score += 2;
        matchedLabels.push('Kết cấu');
      }
      if (filters.formats.length > 0 && attr.format && filters.formats.includes(attr.format)) {
        score += 2;
        matchedLabels.push('Hình thức');
      }
      if (
        filters.tasteProfiles.length > 0 &&
        attr.tasteProfiles?.some((p) => filters.tasteProfiles.includes(p))
      ) {
        score += 2;
        matchedLabels.push('Khẩu vị');
      }

      scored.push({
        cake,
        availability,
        matchedLabels,
        score,
        fromOtherBranches,
      });
    }

    return scored
      .sort((a, b) => b.score - a.score || a.cake.priceVnd - b.cake.priceVnd)
      .slice(0, 3);
  }, [effectiveBranchIds, filteredResults.length, filters, isBudgetModified]);

  // Build active removable chips
  const activeChips = useMemo<ActiveChip[]>(() => {
    const chips: ActiveChip[] = [];

    for (const branchId of filters.selectedBranchIds) {
      const b = getBranchById(branchId);
      if (!b) continue;
      chips.push({
        id: `branch-${branchId}`,
        label: `Chi nhánh: ${b.shortName}`,
        onRemove: () => handleToggleBranch(branchId),
      });
    }

    for (const flavor of filters.flavors) {
      chips.push({
        id: `flavor-${flavor}`,
        label: `Vị: ${flavor}`,
        onRemove: () =>
          setFilters((prev) => ({
            ...prev,
            flavors: prev.flavors.filter((f) => f !== flavor),
          })),
      });
    }

    for (const sw of filters.sweetness) {
      chips.push({
        id: `sweet-${sw}`,
        label: SWEETNESS_LABELS[sw],
        onRemove: () =>
          setFilters((prev) => ({
            ...prev,
            sweetness: prev.sweetness.filter((s) => s !== sw),
          })),
      });
    }

    for (const sr of filters.servingRanges) {
      chips.push({
        id: `serving-${sr}`,
        label: SERVING_RANGE_LABELS[sr],
        onRemove: () =>
          setFilters((prev) => ({
            ...prev,
            servingRanges: prev.servingRanges.filter((s) => s !== sr),
          })),
      });
    }

    if (isBudgetModified) {
      chips.push({
        id: 'budget',
        label: `Ngân sách: ${formatVnd(filters.budgetMin)} – ${formatVnd(filters.budgetMax)}`,
        onRemove: () =>
          setFilters((prev) => ({
            ...prev,
            budgetMin: facets.minPriceVnd,
            budgetMax: facets.maxPriceVnd,
          })),
      });
    }

    for (const ct of filters.cakeTypes) {
      chips.push({
        id: `type-${ct}`,
        label: `Loại: ${ct}`,
        onRemove: () =>
          setFilters((prev) => ({
            ...prev,
            cakeTypes: prev.cakeTypes.filter((item) => item !== ct),
          })),
      });
    }

    for (const occ of filters.occasions) {
      chips.push({
        id: `occ-${occ}`,
        label: `Dịp: ${occ}`,
        onRemove: () =>
          setFilters((prev) => ({
            ...prev,
            occasions: prev.occasions.filter((item) => item !== occ),
          })),
      });
    }

    for (const tex of filters.textures) {
      chips.push({
        id: `tex-${tex}`,
        label: `Kết cấu: ${tex}`,
        onRemove: () =>
          setFilters((prev) => ({
            ...prev,
            textures: prev.textures.filter((item) => item !== tex),
          })),
      });
    }

    for (const fmt of filters.formats) {
      chips.push({
        id: `fmt-${fmt}`,
        label: `Hình thức: ${CAKE_FORMAT_LABELS[fmt]}`,
        onRemove: () =>
          setFilters((prev) => ({
            ...prev,
            formats: prev.formats.filter((item) => item !== fmt),
          })),
      });
    }

    for (const tp of filters.tasteProfiles) {
      chips.push({
        id: `taste-${tp}`,
        label: `Khẩu vị: ${tp}`,
        onRemove: () =>
          setFilters((prev) => ({
            ...prev,
            tasteProfiles: prev.tasteProfiles.filter((item) => item !== tp),
          })),
      });
    }

    if (filters.keyword.trim()) {
      chips.push({
        id: 'keyword',
        label: `Tìm: "${filters.keyword.trim()}"`,
        onRemove: () => setFilters((prev) => ({ ...prev, keyword: '' })),
      });
    }

    return chips;
  }, [facets.maxPriceVnd, facets.minPriceVnd, filters, isBudgetModified]);

  // Open Detail & Quick-Reserve Modal for a cake
  const openDetailModal = (cake: ReadyCakeItem, availability: CakeBranchAvailabilitySummary) => {
    const firstPreferredBranch =
      availability.inStockBranches[0]?.branch.id ||
      availability.unconfirmedBranches[0]?.id ||
      '';

    setInspectingCake(cake);
    setReserveBranchId(firstPreferredBranch);
    setReserveFulfillment('delivery');
    setReserveTimeSlot(READY_DELIVERY_SLOTS[0]);
    setWritingText('');
    setReserveNote('');
    setReserveQty(1);
    setIncludedCandleChoice('stick');
    setIncludedCandleNumbers('');
    setExtraNumberDigits([]);
    setExtraItemQuantities({});
  };

  const handleChangeExtraItemQuantity = (itemId: string, nextQty: number) => {
    setExtraItemQuantities((prev) => {
      if (nextQty <= 0) {
        const next = { ...prev };
        delete next[itemId];
        return next;
      }
      return { ...prev, [itemId]: nextQty };
    });
  };

  const isInspectingBento = useMemo(() => {
    if (!inspectingCake) return false;
    return isBentoAccessoryKit({
      categoryId: inspectingCake.categoryId,
      name: inspectingCake.name,
      format: inspectingCake.attributes.format,
    });
  }, [inspectingCake]);

  const selectedExtraAccessories = useMemo(
    () => buildSelectedExtraAccessories(extraNumberDigits, extraItemQuantities),
    [extraNumberDigits, extraItemQuantities]
  );

  const extraAccessoriesTotalVnd = useMemo(
    () => calculateAccessoriesTotalVnd(selectedExtraAccessories),
    [selectedExtraAccessories]
  );

  // Branches eligible for reserving the currently inspected cake
  const inspectingCakeBranches = useMemo(() => {
    if (!inspectingCake) {
      return {
        inStockBranches: [] as Array<{ branch: (typeof STORE_BRANCHES)[number]; quantity: number }>,
        unconfirmedBranches: [] as typeof STORE_BRANCHES,
      };
    }
    const selectedAvail = getCakeAvailabilityForBranches(inspectingCake, effectiveBranchIds);
    if (selectedAvail.isDisplayable) {
      return {
        inStockBranches: selectedAvail.inStockBranches,
        unconfirmedBranches: selectedAvail.unconfirmedBranches,
      };
    }
    const allAvail = getCakeAvailabilityForBranches(inspectingCake, activeBranchIds);
    return {
      inStockBranches: allAvail.inStockBranches,
      unconfirmedBranches: allAvail.unconfirmedBranches,
    };
  }, [effectiveBranchIds, inspectingCake, activeBranchIds]);

  const activeReserveBranch = useMemo(
    () => getBranchById(reserveBranchId),
    [reserveBranchId]
  );

  const activeReserveRecord = useMemo(() => {
    if (!inspectingCake || !reserveBranchId) return undefined;
    return inspectingCake.inventoryByBranch[reserveBranchId];
  }, [inspectingCake, reserveBranchId]);

  const maxReservableQty =
    activeReserveRecord?.status === 'in_stock'
      ? Math.max(1, activeReserveRecord.quantity ?? 1)
      : 5;

  // Detect if cart already has a ready-made cake from a different branch (no auto-merging!)
  const otherBranchInCart = useMemo(() => {
    if (!reserveBranchId) return undefined;
    const match = cart.find(
      (item) =>
        item.config.isReadyMade &&
        item.config.readyBranchId &&
        item.config.readyBranchId !== reserveBranchId
    );
    return match?.config.readyBranchId ? getBranchById(match.config.readyBranchId) : undefined;
  }, [cart, reserveBranchId]);

  const handleSwitchReserveFulfillment = (next: 'pickup' | 'delivery') => {
    setReserveFulfillment(next);
    setReserveTimeSlot(next === 'delivery' ? READY_DELIVERY_SLOTS[0] : READY_PICKUP_SLOTS[0]);
  };

  const confirmAddReadyCake = (goToRequestNow: boolean) => {
    if (!inspectingCake || !activeReserveBranch) return;
    const clampedQty = Math.min(Math.max(1, reserveQty), maxReservableQty);
    const todayStr = new Date().toISOString().split('T')[0];
    const isUnconfirmedInventory = activeReserveRecord?.status === 'unconfirmed';
    const unitTotalVnd = inspectingCake.priceVnd + extraAccessoriesTotalVnd;

    const breakdown = [
      {
        label: `Bánh có sẵn tại ${activeReserveBranch.shortName} (${inspectingCake.size}${/^\d+$/.test(inspectingCake.size) ? 'cm' : ''})`,
        amountVnd: inspectingCake.priceVnd,
      },
      ...selectedExtraAccessories.map((acc) => ({
        label: acc.detail
          ? `Phụ kiện thêm: ${acc.label} (${acc.detail})`
          : `Phụ kiện thêm: ${acc.label} ×${acc.qty}`,
        amountVnd: acc.unitPriceVnd * acc.qty,
      })),
    ];

    const resolvedCartImage = activeReserveRecord?.branchImage || inspectingCake.image;

    addToCart({
      id: `ready-${inspectingCake.id}-${activeReserveBranch.id}-${Date.now()}`,
      productId: inspectingCake.id,
      title: `${inspectingCake.name} (Có sẵn · ${activeReserveBranch.shortName})`,
      image: resolvedCartImage,
      qty: clampedQty,
      config: {
        categoryId: inspectingCake.categoryId,
        productId: inspectingCake.id,
        productName: inspectingCake.name,
        variantId: 'ready_made',
        variantLabel: `${inspectingCake.variantLabel} · ${activeReserveBranch.address}`,
        format:
          inspectingCake.attributes.format === 'set_banh'
            ? 'set'
            : inspectingCake.attributes.format === 'banh_ly'
              ? 'cup_set'
              : inspectingCake.categoryId === 'MINI'
                ? 'mini'
                : 'whole_cake',
        size: inspectingCake.size,
        flavor: inspectingCake.flavor,
        writingText: inspectingCake.allowQuickWriting ? writingText.trim() || undefined : undefined,
        desiredDate: todayStr,
        desiredTimeSlot: reserveTimeSlot,
        desiredFulfillment: reserveFulfillment,
        note:
          reserveNote.trim() ||
          (reserveFulfillment === 'delivery'
            ? `Giữ bánh có sẵn & giao khung giờ ${reserveTimeSlot}.`
            : `Giữ bánh có sẵn tại ${activeReserveBranch.shortName}, ghé lấy khung giờ ${reserveTimeSlot}.`),
        isSameDay: true,
        isReadyMade: true,
        readyBranchId: activeReserveBranch.id,
        readyBranchName: activeReserveBranch.address,
        includedAccessoryKit: isInspectingBento ? 'bento' : 'standard',
        includedCandleChoice: isInspectingBento ? undefined : includedCandleChoice,
        includedCandleNumbers:
          !isInspectingBento && includedCandleChoice === 'number'
            ? includedCandleNumbers.trim() || undefined
            : undefined,
        extraAccessories: selectedExtraAccessories.length > 0 ? selectedExtraAccessories : undefined,
      },
      quote: {
        status: 'priced',
        totalVnd: unitTotalVnd,
        breakdown,
        warnings: [
          isUnconfirmedInventory
            ? `Tình trạng bánh tại ${activeReserveBranch.address} cần cửa hàng kiểm tra lại — tư vấn viên sẽ xác nhận sớm qua chat.`
            : `Tình trạng bánh tại ${activeReserveBranch.address} có thể thay đổi theo lượt khách ghé tiệm — tư vấn viên sẽ xác nhận giữ bánh qua chat.`,
        ],
        consultationReasons: [],
        priceVersion: PRICE_VERSION,
      },
    });

    const addedName = inspectingCake.name;
    const addedBranchName = activeReserveBranch.shortName;
    setInspectingCake(null);

    if (goToRequestNow) {
      navigate('/gui-yeu-cau');
    } else {
      setAddedFeedback(`Đã thêm "${addedName}" (${addedBranchName}) vào giỏ bánh.`);
    }
  };

  // Render a single editorial cake card (used in both main grid & closest suggestions)
  const renderCakeCard = (
    cake: ReadyCakeItem,
    availability: CakeBranchAvailabilitySummary,
    idx: number,
    suggestionMeta?: { matchedLabels: string[]; fromOtherBranches: boolean }
  ) => {
    const stageMeta = getCakeStageMeta(cake.name, cake.categoryId);
    const hasConfirmedStock = availability.inStockBranches.length > 0;
    const visibleBranches = availability.inStockBranches.slice(0, 3);
    const extraBranchCount = Math.max(0, availability.inStockBranches.length - visibleBranches.length);
    const sizeDisplay = `${cake.size}${/^\d+$/.test(cake.size) ? 'cm' : ''}`;
    const servingDisplay = cake.attributes.servingRange
      ? SERVING_RANGE_LABELS[cake.attributes.servingRange]
      : undefined;
    const sweetnessDisplay = cake.attributes.sweetness
      ? SWEETNESS_LABELS[cake.attributes.sweetness]
      : undefined;

    const cardTone = READY_CARD_TONES[idx % READY_CARD_TONES.length];

    // Branch real-photo rule:
    // - Viewing 1 specific branch: prioritize that branch's custom real photo
    // - Viewing all/multiple branches: show Product Master default photo on cards (daily branch cake already uses its real photo)
    const singleBranchId = effectiveBranchIds.length === 1 ? effectiveBranchIds[0] : null;
    const singleBranchRec = singleBranchId ? cake.inventoryByBranch[singleBranchId] : undefined;
    const singleBranchObj = singleBranchId ? getBranchById(singleBranchId) : undefined;
    const cardImageSrc = singleBranchRec?.branchImage || cake.image;
    const showingBranchRealPhoto = Boolean(singleBranchRec?.branchImage);
    const branchNoteLine = singleBranchRec?.branchNote;

    return (
      <EditorialReveal key={cake.id} delay={(idx % 3) * 0.04}>
        <motion.article
          whileHover={{ y: -6, rotate: idx % 2 === 0 ? -0.4 : 0.4 }}
          transition={{ type: 'spring', stiffness: 360, damping: 24 }}
          className="group relative rounded-[2rem] bg-white border border-brand-blue/10 p-3.5 flex flex-col h-full shadow-xs hover:border-brand-pink hover:shadow-[0_22px_40px_-18px_rgba(0,15,127,0.2)] transition-colors"
        >
          {idx % 3 === 0 && (
            <WashiTape
              color={idx % 2 === 0 ? 'lime' : 'pink'}
              className="absolute -top-2 left-8 z-20 -rotate-3 opacity-90"
            />
          )}

          {/* Large Product Imagery */}
          <button
            type="button"
            onClick={() => openDetailModal(cake, availability)}
            className="text-left block w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-pink rounded-[1.5rem] relative"
            aria-label={`Xem chi tiết ${cake.name}`}
          >
            <CakeCutoutStage
              src={cardImageSrc}
              alt={cake.name}
              backdropTitle={stageMeta.backdropTitle}
              backdropKicker={stageMeta.backdropKicker}
              tone={cardTone}
              pattern={stageMeta.pattern}
              aspectClassName="aspect-[4/3.4]"
              className="rounded-[1.5rem]"
              enableParallax
              parallaxDepth={idx % 3 === 1 ? 14 : 10}
            />
            {(showingBranchRealPhoto || cake.isDailyBranchCake) && (
              <span className="absolute bottom-2.5 left-2.5 z-20 px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-xs border border-brand-blue/15 text-[10px] font-extrabold text-brand-blue shadow-xs">
                {showingBranchRealPhoto && singleBranchObj
                  ? `Ảnh thực tế · ${singleBranchObj.shortName}`
                  : 'Mẫu mới hôm nay'}
              </span>
            )}
          </button>

          {/* Clean Editorial Content */}
          <div className="pt-4 px-2 pb-1.5 flex-1 flex flex-col">
            {/* Quiet Unboxed Metadata Line */}
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-brand-pink font-semibold">
              <span>{cake.attributes.cakeType ?? cake.categoryLabel}</span>
              <span aria-hidden="true" className="text-brand-blue/30">
                ·
              </span>
              <span>{sizeDisplay}</span>
              {servingDisplay && (
                <>
                  <span aria-hidden="true" className="text-brand-blue/30">
                    ·
                  </span>
                  <span className="text-text-muted font-medium">{servingDisplay}</span>
                </>
              )}
              {sweetnessDisplay && (
                <>
                  <span aria-hidden="true" className="text-brand-blue/30">
                    ·
                  </span>
                  <span className="text-text-muted font-medium">{sweetnessDisplay}</span>
                </>
              )}
            </div>

            {/* Title & Estimated Price */}
            <div className="mt-1.5 flex items-start justify-between gap-3">
              <h3 className="text-lg font-extrabold text-brand-blue leading-snug group-hover:text-brand-pink transition-colors">
                <button
                  type="button"
                  onClick={() => openDetailModal(cake, availability)}
                  className="text-left"
                >
                  {cake.name}
                </button>
              </h3>
            </div>

            <p className="text-xs font-medium text-text-muted mt-0.5">{cake.flavor}</p>
            {branchNoteLine && (
              <p className="text-[11px] font-semibold text-brand-blue/80 mt-1 line-clamp-1">
                Ghi chú quầy: {branchNoteLine}
              </p>
            )}

            {suggestionMeta && suggestionMeta.matchedLabels.length > 0 && (
              <p className="mt-2 text-xs font-semibold text-brand-pink">
                Gần với nhu cầu: {suggestionMeta.matchedLabels.join(' · ')}
              </p>
            )}

            {/* Price Row */}
            <div className="mt-3 flex items-baseline justify-between gap-2">
              <span className="text-xs text-text-muted">Giá dự kiến</span>
              <span className="text-base font-extrabold text-brand-blue tabular-nums">
                {formatVnd(cake.priceVnd)}
              </span>
            </div>

            {/* Selected Branches Availability */}
            <div className="mt-3 pt-3 border-t border-brand-blue/8 space-y-1.5 flex-1">
              {hasConfirmedStock ? (
                <div className="space-y-1">
                  <p className="text-[11px] font-bold text-brand-blue/70 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-brand-pink shrink-0" />
                    <span>
                      {suggestionMeta?.fromOtherBranches
                        ? 'Hiện còn tại chi nhánh khác:'
                        : 'Đang có tại chi nhánh bạn chọn:'}
                    </span>
                  </p>
                  <p className="text-xs text-brand-blue leading-relaxed font-medium">
                    {visibleBranches.map((entry, i) => (
                      <React.Fragment key={entry.branch.id}>
                        {i > 0 && (
                          <span aria-hidden="true" className="text-brand-blue/30 mx-1.5">
                            ·
                          </span>
                        )}
                        <span className="inline-flex items-baseline gap-1">
                          <span>{entry.branch.shortName}</span>
                          <span className="text-[11px] text-emerald-700 font-bold tabular-nums">
                            ({entry.quantity})
                          </span>
                        </span>
                      </React.Fragment>
                    ))}
                    {extraBranchCount > 0 && (
                      <span className="text-text-muted ml-1.5 tabular-nums">
                        +{extraBranchCount} cửa hàng khác
                      </span>
                    )}
                  </p>
                  {availability.unconfirmedBranches.length > 0 && (
                    <p className="text-[11px] text-amber-800 font-medium">
                      Cần xác nhận thêm tại{' '}
                      {availability.unconfirmedBranches.map((b) => b.shortName).join(', ')}
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-1">
                  <p className="text-[11px] font-bold text-amber-800 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>Cần xác nhận với cửa hàng</span>
                  </p>
                  <p className="text-xs text-text-muted leading-relaxed">
                    {availability.unconfirmedBranches.map((b) => b.shortName).join(' · ')}
                  </p>
                </div>
              )}
            </div>

            {/* Primary CTA */}
            <div className="pt-4 mt-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => openDetailModal(cake, availability)}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-brand-blue text-white text-sm font-bold hover:bg-brand-pink transition-colors whitespace-nowrap"
              >
                <span>Xem chi tiết & giữ bánh</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              </motion.button>
            </div>
          </div>
        </motion.article>
      </EditorialReveal>
    );
  };

  return (
    <div className="overflow-x-clip -mb-20">
      {/* =====================================================================
          1. EDITORIAL HERO & MULTI-BRANCH SELECTOR — Starry Imperial Blue Band
         ===================================================================== */}
      <section
        ref={heroRef}
        style={STARRY_NAVY_HERO_STYLE}
        className="relative text-white pt-4 pb-12 sm:pb-16 overflow-hidden"
      >
        <ScallopLip className="-mt-4 mb-8 sm:mb-10" />

        {/* Interactive Official Cake Crush Stickers with Scroll Parallax */}
        <motion.div
          aria-hidden="true"
          style={{ y: heroStickerFloatY }}
          initial={{ opacity: 0, scale: 0.82, rotate: -14 }}
          animate={{ opacity: 1, scale: 1, rotate: -9 }}
          whileHover={{ scale: 1.18, rotate: 6 }}
          transition={{ type: 'spring', stiffness: 380, damping: 16 }}
          className="hidden xl:block absolute top-14 right-[31%] z-10 w-24 cursor-pointer"
        >
          <CakeCrushSticker variant="joy" className="w-full" />
        </motion.div>

        <motion.div
          aria-hidden="true"
          style={{ y: heroStickerDriftY }}
          initial={{ opacity: 0, scale: 0.8, rotate: 14 }}
          animate={{ opacity: 1, scale: 1, rotate: 11 }}
          whileHover={{ scale: 1.22, rotate: -12 }}
          transition={{ type: 'spring', stiffness: 380, damping: 15 }}
          className="hidden lg:block absolute top-14 right-6 xl:right-12 z-10 w-16 xl:w-20 cursor-pointer"
        >
          <CakeCrushSticker variant="croissant" className="w-full" />
        </motion.div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-9 relative z-20">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, ease: EDITORIAL_EASE }}
              className="space-y-3 max-w-2xl"
            >
              <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.16em] text-brand-lime">
                Bánh tươi tại quầy hôm nay · 5 Chi nhánh Đà Nẵng
              </p>
              <h1 className="text-4xl sm:text-5xl lg:text-[3.65rem] font-extrabold text-white tracking-[-0.03em] leading-[1.03] [text-wrap:balance]">
                Có sẵn{' '}
                <span className="relative inline-block text-brand-lime italic font-bold">
                  hôm nay.
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 210 18"
                    fill="none"
                    className="absolute -bottom-2 left-0 w-full h-3.5 text-brand-pink pointer-events-none"
                    preserveAspectRatio="none"
                  >
                    <motion.path
                      d="M4 12 C 56 3, 148 3, 206 11"
                      stroke="currentColor"
                      strokeWidth="6"
                      strokeLinecap="round"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{ pathLength: 1, opacity: 1 }}
                      transition={{ duration: 0.6, delay: 0.14, ease: EDITORIAL_EASE }}
                    />
                  </svg>
                </span>
              </h1>
              <p className="text-sm sm:text-base text-white/80 leading-relaxed pt-1">
                Những chiếc bánh vừa hoàn thiện trong ngày, sẵn sàng cho những khoảnh khắc bất ngờ.
              </p>
            </motion.div>

            <motion.button
              type="button"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.46, delay: 0.08, ease: EDITORIAL_EASE }}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => navigate('/banh')}
              className="shrink-0 inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white/12 border border-white/25 text-white text-xs sm:text-sm font-semibold hover:bg-brand-lime hover:text-brand-blue hover:border-brand-lime transition-colors self-start lg:self-auto whitespace-nowrap backdrop-blur-xs"
            >
              <span>Muốn đặt bánh trước? Xem bộ sưu tập</span>
              <ArrowRight className="w-4 h-4" />
            </motion.button>
          </div>

          {/* Multi-Branch Selector */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <h2 className="text-sm font-bold text-brand-lime">
                  Chọn một hoặc nhiều chi nhánh thuận tiện
                </h2>
                <p className="text-xs text-white/75">
                  {isAllBranchesMode
                    ? 'Đang xem bánh có sẵn trên toàn bộ 5 cửa hàng Đà Nẵng.'
                    : `Đang xem bánh có tại ${filters.selectedBranchIds.length} chi nhánh đã chọn.`}
                </p>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={handleSelectAllBranches}
                aria-pressed={isAllBranchesMode}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-colors whitespace-nowrap ${
                  isAllBranchesMode
                    ? 'bg-brand-lime text-brand-blue shadow-xs'
                    : 'bg-white/12 text-white border border-white/25 hover:bg-white/20'
                }`}
              >
                <Store className="w-3.5 h-3.5" />
                <span>Tất cả 5 cửa hàng</span>
              </motion.button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {activeBranches.map((branch, idx) => {
                const isExplicitlySelected = filters.selectedBranchIds.includes(branch.id);
                const stats = branchStatsMap[branch.id];

                return (
                  <motion.button
                    key={branch.id}
                    type="button"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.38,
                      delay: 0.05 * idx,
                      ease: EDITORIAL_EASE,
                    }}
                    whileHover={{ y: -4 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleToggleBranch(branch.id)}
                    aria-pressed={isExplicitlySelected}
                    className={`relative text-left rounded-3xl p-4 transition-colors flex flex-col justify-between gap-3 border backdrop-blur-xs ${
                      isExplicitlySelected
                        ? 'bg-brand-cream text-brand-blue border-brand-lime shadow-lg'
                        : 'bg-white/10 text-white border-white/18 hover:bg-white/16 hover:border-brand-lime/60'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[11px] font-extrabold tabular-nums ${
                            isExplicitlySelected ? 'text-brand-pink' : 'text-brand-lime'
                          }`}
                        >
                          0{idx + 1} · {branch.area}
                        </span>
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center transition-colors shrink-0 ${
                            isExplicitlySelected
                              ? 'bg-brand-pink text-white'
                              : 'border border-white/30 text-transparent'
                          }`}
                        >
                          <Check className="w-3 h-3" />
                        </span>
                      </div>
                      <span
                        className={`block font-display text-base font-extrabold leading-snug ${
                          isExplicitlySelected ? 'text-brand-blue' : 'text-white'
                        }`}
                      >
                        {branch.shortName}
                      </span>
                      <p
                        className={`text-xs leading-relaxed ${
                          isExplicitlySelected ? 'text-text-muted' : 'text-white/75'
                        }`}
                      >
                        {branch.address}
                      </p>
                    </div>

                    <div
                      className={`pt-2.5 border-t flex items-center justify-between text-xs font-bold tabular-nums ${
                        isExplicitlySelected
                          ? 'border-brand-blue/12 text-brand-blue'
                          : 'border-white/12 text-brand-lime'
                      }`}
                    >
                      <span>{stats.confirmedModels} mẫu sẵn</span>
                      <span
                        className={`text-[11px] font-medium ${
                          isExplicitlySelected ? 'text-text-muted' : 'text-white/70'
                        }`}
                      >
                        {branch.hours}
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>

            {filters.selectedBranchIds.length > 1 && (
              <p className="text-xs text-white/80 leading-relaxed">
                Bạn đang xem bánh tại nhiều cửa hàng cùng lúc. Khi giữ bánh, hãy chọn một chi nhánh
                cụ thể để ghé lấy hoặc giao hàng — mỗi cửa hàng chuẩn bị riêng từng đơn.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Crisp Pattern Break */}
      <BlockRibbonDivider colorA="#000F7F" colorB="#FFE6EC" colorC="#D6F000" />

      {/* =====================================================================
          2. INTERACTIVE FILTER TOOLBAR & SHOWCASE GRID — Warm Cream Canvas
         ===================================================================== */}
      <section className="bg-brand-cream py-8 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
          {/* Brief Cart Feedback Banner */}
          <AnimatePresence>
            {addedFeedback && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="rounded-2xl bg-brand-blue text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-md"
              >
                <div className="flex items-center gap-2.5 text-sm font-semibold">
                  <ShoppingBag className="w-4 h-4 text-brand-lime shrink-0" />
                  <span>{addedFeedback}</span>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/gui-yeu-cau')}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-brand-lime text-brand-blue text-xs font-bold hover:bg-brand-lime-hover transition-colors whitespace-nowrap"
                >
                  <span>Gửi yêu cầu ngay</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ---------------------------------------------------------------
              DESKTOP QUICK FILTER BAR (lg+)
             --------------------------------------------------------------- */}
          <div
            ref={popoverContainerRef}
            className="hidden lg:block rounded-[2rem] bg-white border border-brand-blue/10 p-5 space-y-4 shadow-xs"
          >
            {/* Top Row: Search + Quick Primary Popovers + Advanced Drawer + Sort */}
            <div className="flex items-center gap-3">
              {/* Search */}
              <div className="relative flex-1 min-w-[210px] max-w-xs">
                <Search className="w-4 h-4 text-brand-pink absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={filters.keyword}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, keyword: e.target.value }))
                  }
                  placeholder="Tìm tên bánh, hương vị..."
                  className="w-full rounded-full border border-brand-blue/15 bg-brand-cream/60 pl-10 pr-8 py-2.5 text-sm text-brand-blue placeholder:text-text-muted focus:border-brand-pink focus:bg-white focus:outline-none transition-colors"
                />
                {filters.keyword && (
                  <button
                    type="button"
                    onClick={() => setFilters((prev) => ({ ...prev, keyword: '' }))}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-brand-blue"
                    aria-label="Xóa từ khóa"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Sweetness Popover Trigger */}
              {facets.sweetness.length > 0 && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenPopover((cur) => (cur === 'sweetness' ? null : 'sweetness'))
                    }
                    aria-expanded={openPopover === 'sweetness'}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold border transition-colors whitespace-nowrap ${
                      filters.sweetness.length > 0 || openPopover === 'sweetness'
                        ? 'bg-brand-blue text-white border-brand-blue'
                        : 'bg-white text-brand-blue border-brand-blue/15 hover:border-brand-pink'
                    }`}
                  >
                    <span>
                      Độ ngọt
                      {filters.sweetness.length > 0 ? ` (${filters.sweetness.length})` : ''}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${
                        openPopover === 'sweetness' ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  <AnimatePresence>
                    {openPopover === 'sweetness' && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.98 }}
                        transition={{ duration: 0.16, ease: EDITORIAL_EASE }}
                        className="absolute left-0 top-full mt-2 z-30 w-64 rounded-3xl bg-white border border-brand-blue/12 shadow-xl p-4 space-y-3"
                      >
                        <p className="text-xs font-bold text-brand-blue">Chọn mức độ ngọt</p>
                        <div className="flex flex-wrap gap-2">
                          {facets.sweetness.map((opt) => {
                            const active = filters.sweetness.includes(opt.id);
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() =>
                                  setFilters((prev) => ({
                                    ...prev,
                                    sweetness: toggleValueInArray(prev.sweetness, opt.id),
                                  }))
                                }
                                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors ${
                                  active
                                    ? 'bg-brand-pink text-white'
                                    : 'bg-brand-cream text-brand-blue border border-brand-blue/10 hover:border-brand-pink'
                                }`}
                              >
                                {active && <Check className="w-3.5 h-3.5" />}
                                <span>{opt.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* Servings Popover Trigger */}
              {facets.servingRanges.length > 0 && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenPopover((cur) => (cur === 'servings' ? null : 'servings'))
                    }
                    aria-expanded={openPopover === 'servings'}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold border transition-colors whitespace-nowrap ${
                      filters.servingRanges.length > 0 || openPopover === 'servings'
                        ? 'bg-brand-blue text-white border-brand-blue'
                        : 'bg-white text-brand-blue border-brand-blue/15 hover:border-brand-pink'
                    }`}
                  >
                    <span>
                      Số người ăn
                      {filters.servingRanges.length > 0 ? ` (${filters.servingRanges.length})` : ''}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${
                        openPopover === 'servings' ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  <AnimatePresence>
                    {openPopover === 'servings' && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.98 }}
                        transition={{ duration: 0.16, ease: EDITORIAL_EASE }}
                        className="absolute left-0 top-full mt-2 z-30 w-72 rounded-3xl bg-white border border-brand-blue/12 shadow-xl p-4 space-y-3"
                      >
                        <p className="text-xs font-bold text-brand-blue">Bánh cho bao nhiêu người?</p>
                        <div className="flex flex-wrap gap-2">
                          {facets.servingRanges.map((opt) => {
                            const active = filters.servingRanges.includes(opt.id);
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() =>
                                  setFilters((prev) => ({
                                    ...prev,
                                    servingRanges: toggleValueInArray(prev.servingRanges, opt.id),
                                  }))
                                }
                                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors ${
                                  active
                                    ? 'bg-brand-pink text-white'
                                    : 'bg-brand-cream text-brand-blue border border-brand-blue/10 hover:border-brand-pink'
                                }`}
                              >
                                {active && <Check className="w-3.5 h-3.5" />}
                                <span>{opt.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* Budget Popover Trigger */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenPopover((cur) => (cur === 'budget' ? null : 'budget'))}
                  aria-expanded={openPopover === 'budget'}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold border transition-colors whitespace-nowrap ${
                    isBudgetModified || openPopover === 'budget'
                      ? 'bg-brand-blue text-white border-brand-blue'
                      : 'bg-white text-brand-blue border-brand-blue/15 hover:border-brand-pink'
                  }`}
                >
                  <span className="tabular-nums">
                    {isBudgetModified
                      ? `${Math.round(filters.budgetMin / 1000)}k – ${Math.round(filters.budgetMax / 1000)}k`
                      : 'Ngân sách'}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${
                      openPopover === 'budget' ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {openPopover === 'budget' && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.16, ease: EDITORIAL_EASE }}
                      className="absolute right-0 top-full mt-2 z-30 w-80 rounded-3xl bg-white border border-brand-blue/12 shadow-xl p-5"
                    >
                      <BudgetControl
                        minBound={facets.minPriceVnd}
                        maxBound={facets.maxPriceVnd}
                        valueMin={filters.budgetMin}
                        valueMax={filters.budgetMax}
                        onChange={(nextMin, nextMax) =>
                          setFilters((prev) => ({
                            ...prev,
                            budgetMin: nextMin,
                            budgetMax: nextMax,
                          }))
                        }
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Advanced Filter Drawer Trigger */}
              <button
                type="button"
                onClick={() => {
                  setOpenPopover(null);
                  setAdvancedDrawerOpen(true);
                }}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold border transition-colors whitespace-nowrap ${
                  advancedFilterCount > 0
                    ? 'bg-brand-pink text-white border-brand-pink'
                    : 'bg-brand-pink-soft/75 text-brand-blue border-brand-pink/25 hover:bg-brand-pink-soft'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>
                  Lọc nâng cao{advancedFilterCount > 0 ? ` (${advancedFilterCount})` : ''}
                </span>
              </button>

              {/* Sort Select */}
              <div className="ml-auto flex items-center gap-2 shrink-0">
                <label htmlFor="ready-sort-desktop" className="text-xs font-medium text-text-muted">
                  Sắp xếp:
                </label>
                <select
                  id="ready-sort-desktop"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as ReadyCakeSortOption)}
                  className="rounded-full border border-brand-blue/15 bg-white px-3.5 py-2 text-xs font-bold text-brand-blue focus:border-brand-pink focus:outline-none cursor-pointer"
                >
                  <option value="relevance">Phù hợp nhất</option>
                  <option value="price_asc">Giá tăng dần</option>
                  <option value="price_desc">Giá giảm dần</option>
                </select>
              </div>
            </div>

            {/* Bottom Row: Instant Multi-Select Flavor Discovery Strip */}
            {facets.flavors.length > 0 && (
              <div className="pt-3 border-t border-brand-blue/8 flex items-center gap-2.5 flex-wrap">
                <span className="text-xs font-bold text-brand-blue/75 shrink-0">Hương vị:</span>
                {facets.flavors.map((flavor) => {
                  const active = filters.flavors.includes(flavor);
                  return (
                    <button
                      key={flavor}
                      type="button"
                      onClick={() =>
                        setFilters((prev) => ({
                          ...prev,
                          flavors: toggleValueInArray(prev.flavors, flavor),
                        }))
                      }
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 whitespace-nowrap ${
                        active
                          ? 'bg-brand-pink text-white shadow-xs'
                          : 'bg-brand-cream text-brand-blue border border-brand-blue/10 hover:border-brand-pink hover:bg-brand-pink-soft/50'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                      <span>{flavor}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* ---------------------------------------------------------------
              MOBILE COMPACT FILTER BAR (< lg)
             --------------------------------------------------------------- */}
          <div className="lg:hidden space-y-3">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-brand-pink absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={filters.keyword}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, keyword: e.target.value }))
                  }
                  placeholder="Tìm tên bánh, hương vị..."
                  className="w-full rounded-full border border-brand-blue/15 bg-white pl-10 pr-8 py-2.5 text-sm text-brand-blue placeholder:text-text-muted focus:border-brand-pink focus:outline-none min-h-[44px]"
                />
                {filters.keyword && (
                  <button
                    type="button"
                    onClick={() => setFilters((prev) => ({ ...prev, keyword: '' }))}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted"
                    aria-label="Xóa từ khóa"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setMobileSheetOpen(true)}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold shrink-0 min-h-[44px] transition-colors whitespace-nowrap ${
                  activeChips.length > 0
                    ? 'bg-brand-pink text-white'
                    : 'bg-brand-blue text-white'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>Bộ lọc{activeChips.length > 0 ? ` (${activeChips.length})` : ''}</span>
              </button>
            </div>

            {/* Quick Mobile Flavor Strip + Sort */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              <select
                aria-label="Sắp xếp bánh"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as ReadyCakeSortOption)}
                className="shrink-0 rounded-full border border-brand-blue/15 bg-white px-3.5 py-2 text-xs font-bold text-brand-blue min-h-[38px]"
              >
                <option value="relevance">Phù hợp nhất</option>
                <option value="price_asc">Giá tăng dần</option>
                <option value="price_desc">Giá giảm dần</option>
              </select>

              {facets.flavors.map((flavor) => {
                const active = filters.flavors.includes(flavor);
                return (
                  <button
                    key={flavor}
                    type="button"
                    onClick={() =>
                      setFilters((prev) => ({
                        ...prev,
                        flavors: toggleValueInArray(prev.flavors, flavor),
                      }))
                    }
                    className={`shrink-0 inline-flex items-center gap-1 px-3.5 py-2 rounded-full text-xs font-semibold min-h-[38px] whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-brand-pink text-white'
                        : 'bg-white text-brand-blue border border-brand-blue/12'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5" />}
                    <span>{flavor}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ---------------------------------------------------------------
              RESULTS SUMMARY & REMOVABLE ACTIVE FILTER CHIPS
             --------------------------------------------------------------- */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <p className="text-sm font-bold text-brand-blue tabular-nums">
                {filteredResults.length > 0
                  ? `${filteredResults.length} mẫu bánh phù hợp`
                  : 'Chưa tìm thấy mẫu bánh khớp toàn bộ lựa chọn'}
              </p>

              {activeChips.length > 0 && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-pink hover:text-brand-blue transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Xóa tất cả bộ lọc</span>
                </button>
              )}
            </div>

            <AnimatePresence initial={false}>
              {activeChips.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="flex flex-wrap items-center gap-2"
                >
                  {activeChips.map((chip) => (
                    <motion.button
                      key={chip.id}
                      layout
                      type="button"
                      onClick={chip.onRemove}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-brand-blue/15 text-xs font-semibold text-brand-blue hover:border-brand-pink hover:bg-brand-pink-soft/60 transition-colors"
                    >
                      <span>{chip.label}</span>
                      <X className="w-3.5 h-3.5 text-brand-pink shrink-0" />
                    </motion.button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* ---------------------------------------------------------------
              PRODUCT GRID OR SMART ZERO-RESULT RECOVERY
             --------------------------------------------------------------- */}
          {filteredResults.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {filteredResults.map((entry, idx) =>
                renderCakeCard(entry.cake, entry.availability, idx)
              )}
            </div>
          ) : (
            <div className="space-y-8">
              <div className="rounded-[2.25rem] border border-brand-blue/10 bg-white py-12 px-6 text-center space-y-5">
                <div className="space-y-2 max-w-lg mx-auto">
                  <p className="text-xl font-extrabold text-brand-blue [text-wrap:balance]">
                    Chưa có chiếc bánh nào khớp hết các tiêu chí bạn chọn
                  </p>
                  <p className="text-sm text-text-muted leading-relaxed">
                    Thử bỏ bớt một vài điều kiện bên dưới hoặc mở rộng sang các cửa hàng khác để xem thêm lựa chọn sẵn có hôm nay.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  {filters.selectedBranchIds.length > 0 && (
                    <button
                      type="button"
                      onClick={handleSelectAllBranches}
                      className="px-4 py-2 rounded-full bg-brand-pink-soft text-brand-blue text-xs font-bold hover:bg-brand-pink hover:text-white transition-colors"
                    >
                      Xem cả 5 cửa hàng
                    </button>
                  )}
                  {isBudgetModified && (
                    <button
                      type="button"
                      onClick={() =>
                        setFilters((prev) => ({
                          ...prev,
                          budgetMin: facets.minPriceVnd,
                          budgetMax: facets.maxPriceVnd,
                        }))
                      }
                      className="px-4 py-2 rounded-full bg-brand-cream border border-brand-blue/12 text-brand-blue text-xs font-bold hover:border-brand-pink transition-colors"
                    >
                      Bỏ giới hạn ngân sách
                    </button>
                  )}
                  {advancedFilterCount > 0 && (
                    <button
                      type="button"
                      onClick={clearAdvancedFilters}
                      className="px-4 py-2 rounded-full bg-brand-cream border border-brand-blue/12 text-brand-blue text-xs font-bold hover:border-brand-pink transition-colors"
                    >
                      Bỏ lọc nâng cao
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="px-5 py-2 rounded-full bg-brand-blue text-white text-xs font-bold hover:bg-brand-pink transition-colors"
                  >
                    Xóa tất cả bộ lọc
                  </button>
                </div>
              </div>

              {/* Closest Matching Cake Suggestions */}
              {closestSuggestions.length > 0 && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="text-xl sm:text-2xl font-extrabold text-brand-blue">
                      Những chiếc bánh gần với nhu cầu của bạn
                    </h2>
                    <span className="text-xs text-text-muted">
                      Gợi ý dựa trên các tiêu chí bạn đã chọn
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
                    {closestSuggestions.map((item, idx) =>
                      renderCakeCard(item.cake, item.availability, idx, {
                        matchedLabels: item.matchedLabels,
                        fromOtherBranches: item.fromOtherBranches,
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Playful Editorial Custom Studio Strip */}
          <EditorialReveal>
            <div className="relative rounded-[2.25rem] bg-brand-pink-soft border border-brand-pink/25 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5 overflow-visible">
              <WashiTape
                color="lime"
                className="hidden sm:block absolute -top-2.5 left-10 -rotate-3"
              />
              <motion.div
                aria-hidden="true"
                whileHover={{ scale: 1.2, rotate: -14 }}
                transition={{ type: 'spring', stiffness: 400, damping: 14 }}
                className="hidden md:block absolute -top-7 right-6 w-14 rotate-12 cursor-pointer"
              >
                <CakeCrushSticker variant="cherry-slice" className="w-full" />
              </motion.div>

              <div className="space-y-1.5 max-w-xl">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-brand-pink">
                  Made Just For You
                </p>
                <p className="font-display text-lg sm:text-xl font-extrabold text-brand-blue">
                  Cần bánh thiết kế riêng cho dịp sắp tới?
                </p>
                <p className="text-xs sm:text-sm text-text-body/85 leading-relaxed">
                  Cùng Cake Crush phác họa sắc màu, chọn hương vị và tạo nên chiếc bánh mang dấu ấn riêng cho những ngày đặc biệt sắp tới.
                </p>
              </div>
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => navigate('/tu-thiet-ke')}
                className="shrink-0 inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-brand-blue text-white text-xs sm:text-sm font-extrabold hover:bg-brand-pink transition-colors self-start sm:self-auto whitespace-nowrap shadow-sm"
              >
                <Sparkles className="w-4 h-4 text-brand-lime" />
                <span>Tự thiết kế bánh</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>
            </div>
          </EditorialReveal>
        </div>
      </section>

      <SquiggleDivider topBgColor="#FDF7F0" bottomBgColor="#FFE6EC" strokeColor="#F0547A" />

      {/* =====================================================================
          3. DESKTOP ADVANCED FILTER DRAWER & MOBILE BOTTOM SHEET
         ===================================================================== */}
      <DesktopAdvancedFilterDrawer
        open={advancedDrawerOpen}
        onClose={() => setAdvancedDrawerOpen(false)}
        facets={facets}
        filters={filters}
        onChangeFilters={setFilters}
        resultCount={filteredResults.length}
        advancedCount={advancedFilterCount}
        onClearAdvanced={clearAdvancedFilters}
      />

      <MobileFilterBottomSheet
        open={mobileSheetOpen}
        onClose={() => setMobileSheetOpen(false)}
        facets={facets}
        filters={filters}
        onChangeFilters={setFilters}
        onToggleBranch={handleToggleBranch}
        onSelectAllBranches={handleSelectAllBranches}
        resultCount={filteredResults.length}
        activeFilterCount={activeChips.length}
        onClearAll={clearAllFilters}
      />

      {/* =====================================================================
          4. PRODUCT DETAIL & QUICK-RESERVE MODAL (SINGLE-BRANCH SELECTION)
         ===================================================================== */}
      <AnimatePresence>
        {inspectingCake && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-brand-blue/45 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setInspectingCake(null)}
            role="dialog"
            aria-modal="true"
            aria-label={`Chi tiết và giữ bánh ${inspectingCake.name}`}
          >
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
              className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-3xl bg-white border border-brand-blue/15 shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="px-6 py-4 bg-brand-cream border-b border-border-subtle flex items-center justify-between gap-4 shrink-0">
                <div>
                  <p className="text-[11px] font-bold text-brand-pink">
                    {inspectingCake.attributes.cakeType ?? inspectingCake.categoryLabel}
                  </p>
                  <h2 className="text-base sm:text-lg font-extrabold text-brand-blue">
                    {inspectingCake.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectingCake(null)}
                  className="p-1.5 rounded-full text-brand-blue hover:bg-brand-pink-soft transition-colors"
                  aria-label="Đóng"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-5 overflow-y-auto">
                {/* Summary & Confirmed Attributes (dynamically reflects selected branch photo & note) */}
                <div className="flex flex-col sm:flex-row items-start gap-4">
                  <div className="shrink-0 space-y-1.5">
                    <img
                      src={activeReserveRecord?.branchImage || inspectingCake.image}
                      alt={inspectingCake.name}
                      referrerPolicy="no-referrer"
                      className="w-28 h-28 rounded-2xl object-contain p-2 bg-brand-pink-soft/75 border border-brand-pink/20"
                    />
                    <p className="text-[10px] font-bold text-center text-brand-blue/75 max-w-[7rem] leading-tight">
                      {activeReserveRecord?.branchImage && activeReserveBranch
                        ? `Ảnh thực tế · ${activeReserveBranch.shortName}`
                        : inspectingCake.isDailyBranchCake
                          ? 'Ảnh thực tế trong ngày'
                          : 'Ảnh mẫu tiêu chuẩn'}
                    </p>
                  </div>
                  <div className="min-w-0 flex-1 space-y-2">
                    <p className="text-xs font-semibold text-brand-blue/80">
                      {activeReserveRecord?.branchFlavor || inspectingCake.flavor}
                    </p>
                    <p className="text-xs text-text-body/85 leading-relaxed">
                      {inspectingCake.description}
                    </p>
                    {activeReserveRecord?.branchNote && (
                      <div className="rounded-xl bg-brand-pink-soft/50 border border-brand-pink/20 px-3 py-2 text-[11px] text-brand-blue font-medium">
                        <span className="font-bold">Ghi chú tại {activeReserveBranch?.shortName || 'quầy'}: </span>
                        {activeReserveRecord.branchNote}
                      </div>
                    )}
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 pt-0.5">
                      <span className="text-xs text-text-muted">Giá dự kiến:</span>
                      <span className="text-lg font-extrabold text-brand-pink tabular-nums">
                        {formatVnd(inspectingCake.priceVnd + extraAccessoriesTotalVnd)}
                      </span>
                      {extraAccessoriesTotalVnd > 0 && (
                        <span className="text-[11px] font-semibold text-brand-blue/75 tabular-nums">
                          (gồm +{formatVnd(extraAccessoriesTotalVnd)} phụ kiện)
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Confirmed Product Details (rendered strictly from data) */}
                <div className="rounded-2xl bg-brand-cream/85 px-4 py-3 grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2 text-xs">
                  <div>
                    <span className="text-text-muted block">Kích thước</span>
                    <span className="font-bold text-brand-blue">
                      {inspectingCake.size}
                      {/^\d+$/.test(inspectingCake.size) ? 'cm' : ''}
                    </span>
                  </div>
                  {inspectingCake.attributes.servingRange && (
                    <div>
                      <span className="text-text-muted block">Khẩu phần</span>
                      <span className="font-bold text-brand-blue">
                        {SERVING_RANGE_LABELS[inspectingCake.attributes.servingRange]}
                      </span>
                    </div>
                  )}
                  {inspectingCake.attributes.sweetness && (
                    <div>
                      <span className="text-text-muted block">Độ ngọt</span>
                      <span className="font-bold text-brand-blue">
                        {SWEETNESS_LABELS[inspectingCake.attributes.sweetness]}
                      </span>
                    </div>
                  )}
                  {inspectingCake.attributes.format && (
                    <div>
                      <span className="text-text-muted block">Hình thức</span>
                      <span className="font-bold text-brand-blue">
                        {CAKE_FORMAT_LABELS[inspectingCake.attributes.format]}
                      </span>
                    </div>
                  )}
                  {inspectingCake.attributes.textures &&
                    inspectingCake.attributes.textures.length > 0 && (
                      <div className="col-span-2 sm:col-span-2">
                        <span className="text-text-muted block">Kết cấu</span>
                        <span className="font-bold text-brand-blue">
                          {inspectingCake.attributes.textures.join(' · ')}
                        </span>
                      </div>
                    )}
                </div>

                {/* Choose 1 Specific Branch (never auto-merges branches) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-brand-blue">
                      Chọn 1 chi nhánh nhận hoặc giao bánh
                    </span>
                    <span className="text-[11px] text-text-muted">Mỗi đơn áp dụng 1 cửa hàng</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {inspectingCakeBranches.inStockBranches.map(({ branch, quantity }) => {
                      const selected = reserveBranchId === branch.id;
                      return (
                        <button
                          key={branch.id}
                          type="button"
                          onClick={() => {
                            setReserveBranchId(branch.id);
                            setReserveQty((q) => Math.min(q, quantity));
                          }}
                          className={`text-left rounded-2xl p-3 border transition-colors ${
                            selected
                              ? 'border-brand-blue bg-brand-blue text-white'
                              : 'border-brand-blue/15 bg-white text-brand-blue hover:border-brand-pink'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold">{branch.shortName}</span>
                            <span
                              className={`text-[11px] font-bold tabular-nums ${
                                selected ? 'text-brand-lime' : 'text-emerald-700'
                              }`}
                            >
                              Còn {quantity}
                            </span>
                          </div>
                          <p
                            className={`text-[11px] mt-0.5 truncate ${
                              selected ? 'text-white/80' : 'text-text-muted'
                            }`}
                          >
                            {branch.address}
                          </p>
                        </button>
                      );
                    })}

                    {inspectingCakeBranches.unconfirmedBranches.map((branch) => {
                      const selected = reserveBranchId === branch.id;
                      return (
                        <button
                          key={branch.id}
                          type="button"
                          onClick={() => setReserveBranchId(branch.id)}
                          className={`text-left rounded-2xl p-3 border transition-colors ${
                            selected
                              ? 'border-brand-blue bg-brand-blue text-white'
                              : 'border-amber-300 bg-amber-50/70 text-brand-blue hover:border-brand-pink'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold">{branch.shortName}</span>
                            <span
                              className={`text-[11px] font-bold ${
                                selected ? 'text-brand-lime' : 'text-amber-800'
                              }`}
                            >
                              Cần xác nhận
                            </span>
                          </div>
                          <p
                            className={`text-[11px] mt-0.5 truncate ${
                              selected ? 'text-white/80' : 'text-text-muted'
                            }`}
                          >
                            {branch.address}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {activeReserveRecord?.status === 'unconfirmed' && (
                    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 leading-relaxed">
                      Tình trạng mẫu bánh tại {activeReserveBranch?.shortName} cần cửa hàng kiểm tra
                      trực tiếp. Sau khi bạn gửi yêu cầu, Cake Crush sẽ xác nhận lại ngay qua chat.
                    </p>
                  )}

                  {otherBranchInCart && (
                    <p className="text-xs text-brand-blue bg-brand-pink-soft/75 border border-brand-pink/25 rounded-xl px-3.5 py-2.5 leading-relaxed">
                      Giỏ bánh của bạn đang có mẫu sẵn từ chi nhánh{' '}
                      <strong>{otherBranchInCart.shortName}</strong>. Bánh có sẵn tại từng cửa hàng
                      sẽ được chuẩn bị và giao nhận riêng, không gộp chung về một địa điểm.
                    </p>
                  )}
                </div>

                {/* Quantity */}
                <div className="flex items-center justify-between rounded-2xl bg-brand-cream px-4 py-2.5">
                  <span className="text-xs font-bold text-brand-blue">Số lượng muốn giữ</span>
                  <div className="inline-flex items-center rounded-full border border-brand-blue/15 bg-white">
                    <button
                      type="button"
                      onClick={() => setReserveQty((q) => Math.max(1, q - 1))}
                      className="px-3 py-1 text-sm text-brand-blue hover:bg-brand-pink-soft rounded-l-full"
                    >
                      −
                    </button>
                    <span className="px-3 text-xs font-extrabold tabular-nums text-brand-blue">
                      {reserveQty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setReserveQty((q) => Math.min(maxReservableQty, q + 1))}
                      className="px-3 py-1 text-sm text-brand-blue hover:bg-brand-pink-soft rounded-r-full"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Fulfillment & Time Slot */}
                <div className="rounded-2xl bg-brand-pink-soft/55 border border-brand-pink/20 p-4 space-y-3">
                  <div className="space-y-1.5">
                    <span className="block text-xs font-bold text-brand-blue">
                      Hình thức nhận bánh hôm nay
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleSwitchReserveFulfillment('delivery')}
                        className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-colors ${
                          reserveFulfillment === 'delivery'
                            ? 'border-brand-blue bg-brand-blue text-white'
                            : 'border-brand-blue/15 bg-white text-brand-blue hover:border-brand-pink'
                        }`}
                      >
                        Giao tận nơi
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSwitchReserveFulfillment('pickup')}
                        className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-colors ${
                          reserveFulfillment === 'pickup'
                            ? 'border-brand-blue bg-brand-blue text-white'
                            : 'border-brand-blue/15 bg-white text-brand-blue hover:border-brand-pink'
                        }`}
                      >
                        Ghé lấy tại cửa hàng
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="ready-time-slot"
                      className="flex items-center gap-1.5 text-xs font-bold text-brand-blue mb-1.5"
                    >
                      <Clock className="w-3.5 h-3.5 text-brand-pink" />
                      <span>
                        {reserveFulfillment === 'delivery'
                          ? 'Khung giờ giao dự kiến hôm nay'
                          : 'Khung giờ ghé lấy hôm nay'}
                      </span>
                    </label>
                    <select
                      id="ready-time-slot"
                      value={reserveTimeSlot}
                      onChange={(e) => setReserveTimeSlot(e.target.value)}
                      className="w-full rounded-xl border border-brand-blue/15 bg-white px-3.5 py-2.5 text-sm text-brand-blue focus:border-brand-pink focus:outline-none"
                    >
                      {(reserveFulfillment === 'delivery'
                        ? READY_DELIVERY_SLOTS
                        : READY_PICKUP_SLOTS
                      ).map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {inspectingCake.allowQuickWriting && (
                  <div>
                    <label
                      htmlFor="ready-writing"
                      className="block text-xs font-bold text-brand-blue mb-1.5"
                    >
                      Viết lời chúc trên bánh (miễn phí · không bắt buộc)
                    </label>
                    <input
                      id="ready-writing"
                      type="text"
                      maxLength={60}
                      value={writingText}
                      onChange={(e) => setWritingText(e.target.value)}
                      placeholder="VD: Happy Birthday Linh"
                      className="w-full rounded-xl border border-brand-blue/15 px-3.5 py-2.5 text-sm text-brand-blue focus:border-brand-pink focus:outline-none"
                    />
                  </div>
                )}

                {/* Included Accessories & Extra Party Add-ons */}
                <CakeAccessoriesSection
                  compact
                  isBento={isInspectingBento}
                  includedCandleChoice={includedCandleChoice}
                  onChangeIncludedCandleChoice={setIncludedCandleChoice}
                  includedCandleNumbers={includedCandleNumbers}
                  onChangeIncludedCandleNumbers={setIncludedCandleNumbers}
                  extraNumberDigits={extraNumberDigits}
                  onChangeExtraNumberDigits={setExtraNumberDigits}
                  extraItemQuantities={extraItemQuantities}
                  onChangeExtraItemQuantity={handleChangeExtraItemQuantity}
                />

                <div>
                  <label
                    htmlFor="ready-note"
                    className="block text-xs font-bold text-brand-blue mb-1.5"
                  >
                    Ghi chú thêm (lời chúc trên thiệp, màu phụ kiện, lưu ý giao hàng...)
                  </label>
                  <input
                    id="ready-note"
                    type="text"
                    value={reserveNote}
                    onChange={(e) => setReserveNote(e.target.value)}
                    placeholder="VD: Ghi thiệp chúc mừng sinh nhật, gọi trước khi giao..."
                    className="w-full rounded-xl border border-brand-blue/15 px-3.5 py-2.5 text-sm text-brand-blue focus:border-brand-pink focus:outline-none"
                  />
                </div>

                {(reserveQty > 1 || extraAccessoriesTotalVnd > 0) && (
                  <div className="rounded-2xl bg-brand-cream px-4 py-3 flex items-center justify-between gap-3">
                    <span className="text-xs font-bold text-brand-blue">
                      Tổng tạm tính ({reserveQty} bánh
                      {selectedExtraAccessories.length > 0 ? ' + phụ kiện thêm' : ''})
                    </span>
                    <span className="text-base font-extrabold text-brand-pink tabular-nums">
                      {formatVnd((inspectingCake.priceVnd + extraAccessoriesTotalVnd) * reserveQty)}
                    </span>
                  </div>
                )}

                <p className="text-[11px] text-text-muted leading-relaxed">
                  Không cần thanh toán trước trên website. Sau khi gửi yêu cầu, đội ngũ Cake Crush sẽ
                  nhắn xác nhận giữ bánh, giá cuối cùng và khung giờ giao nhận cùng bạn.
                </p>

                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={!activeReserveBranch}
                    onClick={() => confirmAddReadyCake(true)}
                    className="flex-1 py-3.5 px-5 rounded-full bg-brand-blue text-white text-sm font-bold hover:bg-brand-pink transition-colors disabled:opacity-50"
                  >
                    Gửi yêu cầu giữ bánh
                  </button>
                  <button
                    type="button"
                    disabled={!activeReserveBranch}
                    onClick={() => confirmAddReadyCake(false)}
                    className="py-3.5 px-5 rounded-full border border-brand-blue text-brand-blue text-sm font-bold hover:bg-brand-pink-soft transition-colors disabled:opacity-50"
                  >
                    Thêm vào giỏ
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
