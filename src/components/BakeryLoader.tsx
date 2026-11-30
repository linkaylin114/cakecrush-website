import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

export type BakeryLoaderVariant = 'cake-slices' | 'baking-oven';
export type BakeryLoaderSize = 'sm' | 'md' | 'lg';

interface BakeryLoaderProps {
  variant?: BakeryLoaderVariant;
  size?: BakeryLoaderSize;
  label?: string;
  sublabel?: string;
  className?: string;
}

const SIZE_MAP: Record<BakeryLoaderSize, number> = {
  sm: 52,
  md: 74,
  lg: 108,
};

/**
 * 6 cake slices positioned around a circular pastry plate that glide inward
 * sequentially to assemble a complete frosted cake, finished with a cherry pop.
 */
const CAKE_SLICES = [
  { id: 0, startDeg: -90, dx: 0, dy: -11, fill: '#FBF1E6', frosting: '#FFE6EC', berry: '#F0547A' },
  { id: 1, startDeg: -30, dx: 9.5, dy: -5.5, fill: '#FFE6EC', frosting: '#FFFFFF', berry: '#F0547A' },
  { id: 2, startDeg: 30, dx: 9.5, dy: 5.5, fill: '#FBF1E6', frosting: '#FFE6EC', berry: '#F0547A' },
  { id: 3, startDeg: 90, dx: 0, dy: 11, fill: '#FFE6EC', frosting: '#FFFFFF', berry: '#F0547A' },
  { id: 4, startDeg: 150, dx: -9.5, dy: 5.5, fill: '#FBF1E6', frosting: '#FFE6EC', berry: '#F0547A' },
  { id: 5, startDeg: 210, dx: -9.5, dy: -5.5, fill: '#FFE6EC', frosting: '#FFFFFF', berry: '#F0547A' },
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function buildWedgePath(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  return `M ${cx} ${cy} L ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 0 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)} Z`;
}

function CakeSlicesSvg({ px, reduced }: { px: number; reduced: boolean }) {
  const cx = 60;
  const cy = 60;
  const outerR = 34;
  const innerR = 27;

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="overflow-visible"
    >
      {/* Subtle porcelain cake plate */}
      <circle cx={cx} cy={cy} r="46" fill="#FFFFFF" stroke="#000F7F" strokeOpacity="0.12" strokeWidth="2" />
      <circle
        cx={cx}
        cy={cy}
        r="40"
        stroke="#F0547A"
        strokeOpacity="0.22"
        strokeWidth="1.5"
        strokeDasharray="3 4"
      />

      {/* 6 assembling cake slices */}
      {CAKE_SLICES.map((slice, idx) => {
        const startA = slice.startDeg - 28;
        const endA = slice.startDeg + 28;
        const outerPath = buildWedgePath(cx, cy, outerR, startA, endA);
        const frostingPath = buildWedgePath(cx, cy, innerR, startA + 3, endA - 3);
        const dotPos = polarToCartesian(cx, cy, 20, slice.startDeg);

        // Staggered keyframes so slices snap in one-by-one into a whole cake
        const enterStart = 0.04 + idx * 0.085;
        const enterEnd = enterStart + 0.14;

        return (
          <motion.g
            key={slice.id}
            initial={reduced ? { opacity: 1, x: 0, y: 0, scale: 1 } : { opacity: 0, x: slice.dx, y: slice.dy, scale: 0.88 }}
            animate={
              reduced
                ? { opacity: 1, x: 0, y: 0, scale: 1 }
                : {
                    opacity: [0, 1, 1, 1, 0],
                    x: [slice.dx, 0, 0, 0, slice.dx * 0.4],
                    y: [slice.dy, 0, 0, 0, slice.dy * 0.4],
                    scale: [0.88, 1, 1, 1, 0.94],
                  }
            }
            transition={{
              duration: 2.3,
              repeat: Infinity,
              ease: 'easeInOut',
              times: [0, enterStart, enterEnd, 0.84, 1],
            }}
          >
            <path d={outerPath} fill={slice.fill} stroke="#000F7F" strokeWidth="1.8" strokeLinejoin="round" />
            <path d={frostingPath} fill={slice.frosting} />
            <circle cx={dotPos.x} cy={dotPos.y} r="3.2" fill={slice.berry} />
          </motion.g>
        );
      })}

      {/* Center whipped cream swirl + cherry crowning the completed cake */}
      <motion.g
        initial={reduced ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
        animate={
          reduced
            ? { scale: 1, opacity: 1 }
            : {
                scale: [0, 0, 1.18, 1, 1, 0],
                opacity: [0, 0, 1, 1, 1, 0],
              }
        }
        transition={{
          duration: 2.3,
          repeat: Infinity,
          ease: 'easeOut',
          times: [0, 0.56, 0.68, 0.75, 0.86, 1],
        }}
        style={{ transformOrigin: '60px 60px' }}
      >
        <circle cx={cx} cy={cy} r="10.5" fill="#FFFFFF" stroke="#000F7F" strokeWidth="1.8" />
        <circle cx={cx} cy={cy} r="5.2" fill="#F0547A" />
        <circle cx={cx - 1.6} cy={cy - 1.6} r="1.4" fill="#FFFFFF" fillOpacity="0.85" />
      </motion.g>

      {/* Playful sparkle accent when cake completes */}
      {!reduced && (
        <motion.path
          d="M96 22 L98 27 L103 29 L98 31 L96 36 L94 31 L89 29 L94 27 Z"
          fill="#D6F000"
          stroke="#000F7F"
          strokeWidth="1.2"
          animate={{ scale: [0, 0, 1.15, 0.9, 0], opacity: [0, 0, 1, 1, 0] }}
          transition={{
            duration: 2.3,
            repeat: Infinity,
            times: [0, 0.62, 0.72, 0.84, 1],
          }}
          style={{ transformOrigin: '96px 29px' }}
        />
      )}
    </svg>
  );
}

function BakingOvenSvg({ px, reduced }: { px: number; reduced: boolean }) {
  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="overflow-visible"
    >
      {/* Rising warm bakery steam wisps */}
      {[42, 60, 78].map((x, idx) => (
        <motion.path
          key={x}
          d={`M ${x} 29 C ${x - 4} 23, ${x + 4} 17, ${x} 11`}
          stroke="#F0547A"
          strokeWidth="2.2"
          strokeLinecap="round"
          initial={{ opacity: reduced ? 0.5 : 0, y: 4 }}
          animate={
            reduced
              ? { opacity: 0.5, y: 0 }
              : { opacity: [0, 0.85, 0], y: [6, -3, -9] }
          }
          transition={{
            duration: 1.7,
            repeat: Infinity,
            delay: idx * 0.35,
            ease: 'easeOut',
          }}
        />
      ))}

      {/* Boutique pastel oven body */}
      <rect
        x="18"
        y="34"
        width="84"
        height="70"
        rx="16"
        fill="#FBF1E6"
        stroke="#000F7F"
        strokeWidth="2.4"
      />

      {/* Top control panel bar */}
      <path
        d="M19.2 50 H100.8"
        stroke="#000F7F"
        strokeWidth="2"
        strokeOpacity="0.2"
      />
      {/* Oven knobs */}
      <circle cx="34" cy="42" r="3.2" fill="#F0547A" />
      <circle cx="46" cy="42" r="3.2" fill="#000F7F" />
      <rect x="66" y="39" width="22" height="6" rx="3" fill="#FFE6EC" stroke="#000F7F" strokeWidth="1.4" />
      <motion.circle
        cx="93"
        cy="42"
        r="2.6"
        fill="#D6F000"
        animate={reduced ? { opacity: 1 } : { opacity: [0.35, 1, 0.35] }}
        transition={{ duration: 1.1, repeat: Infinity }}
      />

      {/* Warm glowing oven window */}
      <motion.rect
        x="28"
        y="58"
        width="64"
        height="36"
        rx="9"
        fill="#FFE6EC"
        stroke="#000F7F"
        strokeWidth="2.2"
        animate={reduced ? { fillOpacity: 1 } : { fillOpacity: [0.75, 1, 0.75] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Baking rack */}
      <line x1="33" y1="88" x2="87" y2="88" stroke="#000F7F" strokeWidth="2" strokeLinecap="round" />

      {/* Rising frosted sponge cake inside the oven */}
      <motion.g
        animate={reduced ? { scaleY: 1 } : { scaleY: [0.84, 1.06, 0.96, 0.84] }}
        transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
        style={{ transformOrigin: '60px 88px' }}
      >
        {/* Cake base */}
        <rect
          x="42"
          y="72"
          width="36"
          height="15"
          rx="4"
          fill="#FFFFFF"
          stroke="#000F7F"
          strokeWidth="1.8"
        />
        {/* Frosting drip wave */}
        <path
          d="M42 75 C46 79, 51 73, 55 77 C59 81, 63 73, 67 77 C71 80, 75 75, 78 76 V72 C78 70, 76 69, 74 69 H46 C44 69, 42 70, 42 72 Z"
          fill="#F0547A"
        />
        {/* Little cherry on top */}
        <circle cx="60" cy="65.5" r="3.4" fill="#F0547A" stroke="#000F7F" strokeWidth="1.4" />
      </motion.g>

      {/* Oven feet */}
      <rect x="28" y="104" width="12" height="5" rx="2.5" fill="#000F7F" />
      <rect x="80" y="104" width="12" height="5" rx="2.5" fill="#000F7F" />
    </svg>
  );
}

export function BakeryLoader({
  variant = 'cake-slices',
  size = 'md',
  label,
  sublabel,
  className = '',
}: BakeryLoaderProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const px = SIZE_MAP[size];

  return (
    <div
      role="status"
      aria-live="polite"
      className={`inline-flex flex-col items-center justify-center gap-2.5 text-center select-none ${className}`}
    >
      {variant === 'baking-oven' ? (
        <BakingOvenSvg px={px} reduced={prefersReducedMotion} />
      ) : (
        <CakeSlicesSvg px={px} reduced={prefersReducedMotion} />
      )}
      {label && (
        <div className="space-y-0.5">
          <p className="text-xs sm:text-sm font-bold text-brand-blue tracking-tight">{label}</p>
          {sublabel && <p className="text-[11px] text-text-muted">{sublabel}</p>}
        </div>
      )}
    </div>
  );
}

interface PageTransitionLoaderProps {
  routeKey: string;
}

const ROUTE_LOADER_LABELS: Record<string, string> = {
  '/': 'Đang mở tiệm bánh Cake Crush...',
  '/banh': 'Đang bày bộ sưu tập bánh...',
  '/banh-san': 'Đang kiểm tra tủ bánh hôm nay...',
  '/tu-thiet-ke': 'Đang mở góc tự thiết kế bánh...',
  '/chinh-sach-dat-banh': 'Đang chuẩn bị hướng dẫn đặt bánh...',
  '/gio-hang': 'Đang mở giỏ bánh của bạn...',
};

export function PageTransitionLoader({ routeKey }: PageTransitionLoaderProps) {
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(true);
  const [isInitial, setIsInitial] = useState(true);

  useEffect(() => {
    if (prefersReducedMotion) {
      setVisible(false);
      setIsInitial(false);
      return;
    }

    setVisible(true);
    const duration = isInitial ? 680 : 380;
    const timer = window.setTimeout(() => {
      setVisible(false);
      setIsInitial(false);
    }, duration);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey, prefersReducedMotion]);

  const matchedLabel =
    ROUTE_LOADER_LABELS[routeKey] ||
    (routeKey.startsWith('/banh/')
      ? 'Đang chuẩn bị chi tiết chiếc bánh...'
      : 'Đang chuẩn bị chút ngọt ngào...');

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="bakery-page-loader"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="fixed inset-0 z-[70] pointer-events-none flex items-center justify-center bg-brand-cream/80 backdrop-blur-[3px]"
        >
          <motion.div
            initial={{ scale: 0.94, y: 6 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.96, y: -6 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="rounded-[2rem] bg-white/95 border border-brand-pink/20 px-7 py-6 shadow-xl flex flex-col items-center gap-2"
          >
            <BakeryLoader
              variant={routeKey.startsWith('/tu-thiet-ke') ? 'baking-oven' : 'cake-slices'}
              size="md"
              label={matchedLabel}
              sublabel="Cake Crush"
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
