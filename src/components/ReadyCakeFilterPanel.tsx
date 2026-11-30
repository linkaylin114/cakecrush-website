import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import {
  CakeFormatId,
  ReadyCakeFilterFacets,
  ServingRangeId,
  STORE_BRANCHES,
  SweetnessLevel,
} from '../data/readyCakes';
import { formatVnd } from '../services/pricingAdapter';
import { EDITORIAL_EASE } from './EditorialMotion';

export type ReadyCakeSortOption = 'relevance' | 'price_asc' | 'price_desc';

export interface ReadyCakeFilterState {
  selectedBranchIds: string[];
  flavors: string[];
  sweetness: SweetnessLevel[];
  servingRanges: ServingRangeId[];
  budgetMin: number;
  budgetMax: number;
  cakeTypes: string[];
  occasions: string[];
  textures: string[];
  formats: CakeFormatId[];
  tasteProfiles: string[];
  keyword: string;
}

export interface BudgetPreset {
  id: string;
  label: string;
  min: number;
  max: number;
}

export function buildBudgetPresets(minPrice: number, maxPrice: number): BudgetPreset[] {
  const presets: BudgetPreset[] = [
    { id: 'under_150', label: 'Dưới 150k', min: minPrice, max: Math.min(150000, maxPrice) },
    { id: '150_280', label: '150k – 280k', min: Math.max(150000, minPrice), max: Math.min(280000, maxPrice) },
    { id: '280_380', label: '280k – 380k', min: Math.max(280000, minPrice), max: Math.min(380000, maxPrice) },
    { id: 'over_380', label: 'Trên 380k', min: Math.max(380000, minPrice), max: maxPrice },
  ];
  return presets.filter((p) => p.min <= p.max);
}

export function createInitialFilterState(
  branchIds: string[],
  facets: ReadyCakeFilterFacets
): ReadyCakeFilterState {
  return {
    selectedBranchIds: branchIds,
    flavors: [],
    sweetness: [],
    servingRanges: [],
    budgetMin: facets.minPriceVnd,
    budgetMax: facets.maxPriceVnd,
    cakeTypes: [],
    occasions: [],
    textures: [],
    formats: [],
    tasteProfiles: [],
    keyword: '',
  };
}

export function toggleValueInArray<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

interface FilterOptionChipGroupProps<T extends string> {
  label: string;
  options: Array<{ id: T; label: string }>;
  selected: T[];
  onToggle: (value: T) => void;
}

export function FilterOptionChipGroup<T extends string>({
  label,
  options,
  selected,
  onToggle,
}: FilterOptionChipGroupProps<T>) {
  if (options.length === 0) return null;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-brand-blue">{label}</span>
        {selected.length > 0 && (
          <span className="text-[11px] font-semibold text-brand-pink tabular-nums">
            Đã chọn {selected.length}
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = selected.includes(opt.id);
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onToggle(opt.id)}
              aria-pressed={active}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-all duration-150 whitespace-nowrap min-h-[36px] ${
                active
                  ? 'bg-brand-blue text-white shadow-xs'
                  : 'bg-brand-cream/80 text-brand-blue border border-brand-blue/12 hover:border-brand-pink hover:bg-brand-pink-soft/60'
              }`}
            >
              {active && <Check className="w-3.5 h-3.5 shrink-0" />}
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface BudgetControlProps {
  minBound: number;
  maxBound: number;
  valueMin: number;
  valueMax: number;
  onChange: (nextMin: number, nextMax: number) => void;
}

export function BudgetControl({
  minBound,
  maxBound,
  valueMin,
  valueMax,
  onChange,
}: BudgetControlProps) {
  const presets = buildBudgetPresets(minBound, maxBound);
  const step = 10000;
  const safeSpan = Math.max(step, maxBound - minBound);
  const leftPercent = Math.max(0, Math.min(100, ((valueMin - minBound) / safeSpan) * 100));
  const rightPercent = Math.max(0, Math.min(100, ((valueMax - minBound) / safeSpan) * 100));
  const isModified = valueMin > minBound || valueMax < maxBound;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-brand-blue">Khoảng giá dự kiến</span>
        {isModified && (
          <button
            type="button"
            onClick={() => onChange(minBound, maxBound)}
            className="text-[11px] font-semibold text-brand-pink hover:underline"
          >
            Đặt lại giá
          </button>
        )}
      </div>

      {/* Quick Presets */}
      <div className="flex flex-wrap gap-2">
        {presets.map((preset) => {
          const active = valueMin === preset.min && valueMax === preset.max;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                if (active) {
                  onChange(minBound, maxBound);
                } else {
                  onChange(preset.min, preset.max);
                }
              }}
              aria-pressed={active}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'bg-brand-pink text-white'
                  : 'bg-brand-cream text-brand-blue border border-brand-blue/12 hover:border-brand-pink'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Interactive Dual Range Slider */}
      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between text-xs font-bold text-brand-blue tabular-nums">
          <span>{formatVnd(valueMin)}</span>
          <span className="text-text-muted font-normal">đến</span>
          <span>{formatVnd(valueMax)}</span>
        </div>

        <div className="relative h-6 flex items-center">
          <div className="w-full h-1.5 rounded-full bg-brand-blue/12 overflow-hidden relative">
            <div
              className="absolute top-0 bottom-0 bg-brand-pink rounded-full"
              style={{
                left: `${leftPercent}%`,
                width: `${Math.max(2, rightPercent - leftPercent)}%`,
              }}
            />
          </div>

          <input
            type="range"
            aria-label="Ngân sách tối thiểu"
            min={minBound}
            max={maxBound}
            step={step}
            value={valueMin}
            onChange={(e) => {
              const next = Math.min(Number(e.target.value), valueMax);
              onChange(next, valueMax);
            }}
            className="absolute inset-0 w-full appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-brand-blue [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-brand-blue [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:cursor-pointer"
          />

          <input
            type="range"
            aria-label="Ngân sách tối đa"
            min={minBound}
            max={maxBound}
            step={step}
            value={valueMax}
            onChange={(e) => {
              const next = Math.max(Number(e.target.value), valueMin);
              onChange(valueMin, next);
            }}
            className="absolute inset-0 w-full appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-brand-pink [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-brand-pink [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
}

interface DesktopAdvancedDrawerProps {
  open: boolean;
  onClose: () => void;
  facets: ReadyCakeFilterFacets;
  filters: ReadyCakeFilterState;
  onChangeFilters: React.Dispatch<React.SetStateAction<ReadyCakeFilterState>>;
  resultCount: number;
  advancedCount: number;
  onClearAdvanced: () => void;
}

export function DesktopAdvancedFilterDrawer({
  open,
  onClose,
  facets,
  filters,
  onChangeFilters,
  resultCount,
  advancedCount,
  onClearAdvanced,
}: DesktopAdvancedDrawerProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 bg-brand-blue/35 backdrop-blur-xs flex justify-end"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Bộ lọc nâng cao"
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-brand-blue/10"
          >
            {/* Header */}
            <div className="px-6 py-5 bg-brand-cream border-b border-brand-blue/10 flex items-center justify-between gap-4 shrink-0">
              <div className="space-y-0.5">
                <p className="text-[11px] font-bold text-brand-pink">Tinh chỉnh theo gu</p>
                <h2 className="text-lg font-extrabold text-brand-blue">Bộ lọc nâng cao</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-full flex items-center justify-center text-brand-blue hover:bg-brand-pink-soft transition-colors"
                aria-label="Đóng bộ lọc nâng cao"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
              <FilterOptionChipGroup
                label="Loại bánh"
                options={facets.cakeTypes.map((v) => ({ id: v, label: v }))}
                selected={filters.cakeTypes}
                onToggle={(v) =>
                  onChangeFilters((prev) => ({
                    ...prev,
                    cakeTypes: toggleValueInArray(prev.cakeTypes, v),
                  }))
                }
              />

              <div className="h-px bg-brand-blue/8" />

              <FilterOptionChipGroup
                label="Dịp sử dụng"
                options={facets.occasions.map((v) => ({ id: v, label: v }))}
                selected={filters.occasions}
                onToggle={(v) =>
                  onChangeFilters((prev) => ({
                    ...prev,
                    occasions: toggleValueInArray(prev.occasions, v),
                  }))
                }
              />

              <div className="h-px bg-brand-blue/8" />

              <FilterOptionChipGroup
                label="Kết cấu bánh"
                options={facets.textures.map((v) => ({ id: v, label: v }))}
                selected={filters.textures}
                onToggle={(v) =>
                  onChangeFilters((prev) => ({
                    ...prev,
                    textures: toggleValueInArray(prev.textures, v),
                  }))
                }
              />

              <div className="h-px bg-brand-blue/8" />

              <FilterOptionChipGroup
                label="Hình thức"
                options={facets.formats}
                selected={filters.formats}
                onToggle={(v) =>
                  onChangeFilters((prev) => ({
                    ...prev,
                    formats: toggleValueInArray(prev.formats, v),
                  }))
                }
              />

              <div className="h-px bg-brand-blue/8" />

              <FilterOptionChipGroup
                label="Khẩu vị"
                options={facets.tasteProfiles.map((v) => ({ id: v, label: v }))}
                selected={filters.tasteProfiles}
                onToggle={(v) =>
                  onChangeFilters((prev) => ({
                    ...prev,
                    tasteProfiles: toggleValueInArray(prev.tasteProfiles, v),
                  }))
                }
              />
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-white border-t border-brand-blue/10 flex items-center gap-3 shrink-0">
              {advancedCount > 0 && (
                <button
                  type="button"
                  onClick={onClearAdvanced}
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-full border border-brand-blue/15 text-xs font-bold text-brand-blue hover:bg-brand-pink-soft transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Đặt lại</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3 px-5 rounded-full bg-brand-blue text-white text-sm font-bold hover:bg-brand-pink transition-colors tabular-nums"
              >
                Xem {resultCount} mẫu bánh phù hợp
              </button>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface MobileFilterBottomSheetProps {
  open: boolean;
  onClose: () => void;
  facets: ReadyCakeFilterFacets;
  filters: ReadyCakeFilterState;
  onChangeFilters: React.Dispatch<React.SetStateAction<ReadyCakeFilterState>>;
  onToggleBranch: (branchId: string) => void;
  onSelectAllBranches: () => void;
  resultCount: number;
  activeFilterCount: number;
  onClearAll: () => void;
}

export function MobileFilterBottomSheet({
  open,
  onClose,
  facets,
  filters,
  onChangeFilters,
  onToggleBranch,
  onSelectAllBranches,
  resultCount,
  activeFilterCount,
  onClearAll,
}: MobileFilterBottomSheetProps) {
  const allBranchesSelected = filters.selectedBranchIds.length === 0;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 bg-brand-blue/45 backdrop-blur-xs flex items-end lg:hidden"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Bộ lọc bánh có sẵn"
        >
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-h-[88vh] bg-white rounded-t-[2rem] flex flex-col overflow-hidden shadow-2xl"
          >
            {/* Drag Handle + Header */}
            <div className="pt-3 pb-4 px-5 bg-brand-cream border-b border-brand-blue/10 shrink-0 space-y-2">
              <div className="w-10 h-1 rounded-full bg-brand-blue/20 mx-auto" />
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-brand-pink" />
                  <h2 className="text-base font-extrabold text-brand-blue">
                    Tìm bánh phù hợp
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-brand-blue hover:bg-brand-pink-soft"
                  aria-label="Đóng bộ lọc"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Scrollable Filter Sections */}
            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
              {/* Branches */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-brand-blue">Chi nhánh Đà Nẵng</span>
                  <button
                    type="button"
                    onClick={onSelectAllBranches}
                    className={`text-[11px] font-bold ${
                      allBranchesSelected ? 'text-brand-pink' : 'text-brand-blue underline'
                    }`}
                  >
                    {allBranchesSelected ? 'Đang chọn tất cả' : 'Chọn tất cả'}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {STORE_BRANCHES.map((branch) => {
                    const active = filters.selectedBranchIds.includes(branch.id);
                    return (
                      <button
                        key={branch.id}
                        type="button"
                        onClick={() => onToggleBranch(branch.id)}
                        aria-pressed={active}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors min-h-[40px] ${
                          active
                            ? 'bg-brand-blue text-white'
                            : 'bg-brand-cream text-brand-blue border border-brand-blue/12'
                        }`}
                      >
                        {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                        <span>{branch.shortName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="h-px bg-brand-blue/8" />

              {/* Primary Filters */}
              <FilterOptionChipGroup
                label="Hương vị"
                options={facets.flavors.map((v) => ({ id: v, label: v }))}
                selected={filters.flavors}
                onToggle={(v) =>
                  onChangeFilters((prev) => ({
                    ...prev,
                    flavors: toggleValueInArray(prev.flavors, v),
                  }))
                }
              />

              <FilterOptionChipGroup
                label="Độ ngọt"
                options={facets.sweetness}
                selected={filters.sweetness}
                onToggle={(v) =>
                  onChangeFilters((prev) => ({
                    ...prev,
                    sweetness: toggleValueInArray(prev.sweetness, v),
                  }))
                }
              />

              <FilterOptionChipGroup
                label="Số người ăn"
                options={facets.servingRanges}
                selected={filters.servingRanges}
                onToggle={(v) =>
                  onChangeFilters((prev) => ({
                    ...prev,
                    servingRanges: toggleValueInArray(prev.servingRanges, v),
                  }))
                }
              />

              <BudgetControl
                minBound={facets.minPriceVnd}
                maxBound={facets.maxPriceVnd}
                valueMin={filters.budgetMin}
                valueMax={filters.budgetMax}
                onChange={(nextMin, nextMax) =>
                  onChangeFilters((prev) => ({
                    ...prev,
                    budgetMin: nextMin,
                    budgetMax: nextMax,
                  }))
                }
              />

              <div className="h-px bg-brand-blue/10" />

              {/* Advanced Filters */}
              <div className="space-y-5">
                <p className="text-xs font-extrabold text-brand-pink">Lọc nâng cao theo gu bánh</p>

                <FilterOptionChipGroup
                  label="Loại bánh"
                  options={facets.cakeTypes.map((v) => ({ id: v, label: v }))}
                  selected={filters.cakeTypes}
                  onToggle={(v) =>
                    onChangeFilters((prev) => ({
                      ...prev,
                      cakeTypes: toggleValueInArray(prev.cakeTypes, v),
                    }))
                  }
                />

                <FilterOptionChipGroup
                  label="Dịp sử dụng"
                  options={facets.occasions.map((v) => ({ id: v, label: v }))}
                  selected={filters.occasions}
                  onToggle={(v) =>
                    onChangeFilters((prev) => ({
                      ...prev,
                      occasions: toggleValueInArray(prev.occasions, v),
                    }))
                  }
                />

                <FilterOptionChipGroup
                  label="Kết cấu bánh"
                  options={facets.textures.map((v) => ({ id: v, label: v }))}
                  selected={filters.textures}
                  onToggle={(v) =>
                    onChangeFilters((prev) => ({
                      ...prev,
                      textures: toggleValueInArray(prev.textures, v),
                    }))
                  }
                />

                <FilterOptionChipGroup
                  label="Hình thức"
                  options={facets.formats}
                  selected={filters.formats}
                  onToggle={(v) =>
                    onChangeFilters((prev) => ({
                      ...prev,
                      formats: toggleValueInArray(prev.formats, v),
                    }))
                  }
                />

                <FilterOptionChipGroup
                  label="Khẩu vị"
                  options={facets.tasteProfiles.map((v) => ({ id: v, label: v }))}
                  selected={filters.tasteProfiles}
                  onToggle={(v) =>
                    onChangeFilters((prev) => ({
                      ...prev,
                      tasteProfiles: toggleValueInArray(prev.tasteProfiles, v),
                    }))
                  }
                />
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="px-5 py-4 bg-white border-t border-brand-blue/10 flex items-center gap-3 shrink-0">
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={onClearAll}
                  className="px-4 py-3 rounded-full border border-brand-blue/15 text-xs font-bold text-brand-blue whitespace-nowrap min-h-[44px]"
                >
                  Xóa tất cả
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3 px-5 rounded-full bg-brand-blue text-white text-sm font-bold hover:bg-brand-pink transition-colors min-h-[44px] tabular-nums"
              >
                Xem {resultCount} mẫu bánh
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
