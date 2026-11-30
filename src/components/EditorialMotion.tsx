import React from 'react';
import { motion } from 'motion/react';

export const EDITORIAL_EASE = [0.16, 1, 0.3, 1] as const;

interface EditorialRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}

/**
 * Compositor-only scroll reveal for editorial sections and cards.
 * Uses transform + opacity only and honors prefers-reduced-motion via MotionConfig.
 */
export function EditorialReveal({
  children,
  className = '',
  delay = 0,
  y = 22,
}: EditorialRevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.48, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Soft Piggy Pink scalloped lip connecting the shared Header seamlessly into
 * Warm Cream / Editorial Grid / White page openers.
 */
export function ScallopLip({
  color = '#FFE6EC',
  className = '',
}: {
  color?: string;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`w-full h-5 pointer-events-none ${className}`}
      style={{
        backgroundImage: `radial-gradient(circle at 16px 0px, ${color} 16px, transparent 16.5px)`,
        backgroundSize: '32px 20px',
        backgroundRepeat: 'repeat-x',
      }}
    />
  );
}

/**
 * Smooth organic SVG wave transition between contrasting editorial color surfaces.
 */
export function WaveDivider({
  topBgClass,
  fillColor,
  flip = false,
}: {
  topBgClass: string;
  fillColor: string;
  flip?: boolean;
}) {
  return (
    <div className={topBgClass} aria-hidden="true">
      <svg
        viewBox="0 0 1440 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`w-full h-9 sm:h-14 block ${flip ? 'scale-x-[-1]' : ''}`}
        preserveAspectRatio="none"
      >
        <path
          d="M0 28C260 72 520 0 780 34C1040 68 1240 10 1440 36V64H0V28Z"
          fill={fillColor}
        />
      </svg>
    </div>
  );
}

/**
 * Bold continuous rickrack / squiggle ribbon divider (inspired by Homebody).
 * Creates an unmistakable tactile editorial break between two flat surfaces.
 */
export function SquiggleDivider({
  topBgColor,
  bottomBgColor,
  strokeColor = '#F0547A',
}: {
  topBgColor: string;
  bottomBgColor: string;
  strokeColor?: string;
}) {
  const tileSvg = encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="28" viewBox="0 0 64 28"><path d="M0 14 C 10 2, 22 2, 32 14 C 42 26, 54 26, 64 14" fill="none" stroke="${strokeColor}" stroke-width="7.5" stroke-linecap="round"/></svg>`
  );

  return (
    <div
      aria-hidden="true"
      className="relative w-full h-7 sm:h-8 overflow-hidden select-none"
      style={{
        background: `linear-gradient(to bottom, ${topBgColor} 50%, ${bottomBgColor} 50%)`,
      }}
    >
      <div
        className="w-full h-full"
        style={{
          backgroundImage: `url("data:image/svg+xml,${tileSvg}")`,
          backgroundRepeat: 'repeat-x',
          backgroundPosition: 'center',
          backgroundSize: '64px 28px',
        }}
      />
    </div>
  );
}

/**
 * Crisp two-row alternating architectural block ribbon (inspired by Nectar).
 */
export function BlockRibbonDivider({
  colorA = '#000F7F',
  colorB = '#FFE6EC',
  colorC = '#F0547A',
}: {
  colorA?: string;
  colorB?: string;
  colorC?: string;
}) {
  const tileSvg = encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="44" height="22" viewBox="0 0 44 22"><rect x="0" y="0" width="22" height="11" fill="${colorA}"/><rect x="22" y="0" width="22" height="11" fill="${colorB}"/><rect x="0" y="11" width="22" height="11" fill="${colorB}"/><rect x="22" y="11" width="22" height="11" fill="${colorC}"/></svg>`
  );

  return (
    <div
      aria-hidden="true"
      className="w-full h-[22px] select-none"
      style={{
        backgroundImage: `url("data:image/svg+xml,${tileSvg}")`,
        backgroundRepeat: 'repeat-x',
        backgroundSize: '44px 22px',
      }}
    />
  );
}

/**
 * Woven gingham band separator (inspired by Homebody).
 */
export function GinghamRibbonDivider({
  baseColor = '#FFE6EC',
  accentRgba = 'rgba(0, 15, 127, 0.2)',
}: {
  baseColor?: string;
  accentRgba?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className="w-full h-6 border-y border-brand-blue/10 select-none"
      style={{
        backgroundColor: baseColor,
        backgroundImage: `linear-gradient(90deg, ${accentRgba} 50%, transparent 50%), linear-gradient(${accentRgba} 50%, transparent 50%)`,
        backgroundSize: '16px 16px',
      }}
    />
  );
}

/**
 * Spiral notebook / punch-hole top edge for pinboard or seasonal schedule boards (inspired by Nectar).
 */
export function NotebookPunchHeader({
  holeColor = '#FFE6EC',
  ringColor = '#F0547A',
}: {
  holeColor?: string;
  ringColor?: string;
}) {
  const tileSvg = encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="52" height="28" viewBox="0 0 52 28"><circle cx="26" cy="18" r="8" fill="${holeColor}"/><rect x="23" y="0" width="6" height="14" rx="3" fill="${ringColor}"/></svg>`
  );

  return (
    <div
      aria-hidden="true"
      className="w-full h-7 pointer-events-none select-none"
      style={{
        backgroundImage: `url("data:image/svg+xml,${tileSvg}")`,
        backgroundRepeat: 'repeat-x',
        backgroundPosition: 'center top',
        backgroundSize: '52px 28px',
      }}
    />
  );
}

/**
 * Translucent masking / washi tape strip for taping photos onto pinboards.
 */
export function WashiTape({
  color = 'pink',
  className = '',
}: {
  color?: 'pink' | 'lime' | 'blue' | 'stripe';
  className?: string;
}) {
  const toneClass =
    color === 'lime'
      ? 'bg-brand-lime/90 border border-brand-blue/12'
      : color === 'blue'
        ? 'bg-brand-blue/85'
        : color === 'stripe'
          ? 'bg-editorial-stripes border border-brand-pink/30'
          : 'bg-brand-pink/85';

  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none block h-5 w-20 shadow-xs ${toneClass} ${className}`}
      style={{
        clipPath:
          'polygon(2% 0%, 98% 0%, 100% 25%, 97% 50%, 100% 75%, 98% 100%, 2% 100%, 0% 75%, 3% 50%, 0% 25%)',
      }}
    />
  );
}

const OFFICIAL_STICKER_ASSETS: Record<
  Exclude<CakeCrushStickerVariant, 'star-cluster'>,
  { src: string; alt: string }
> = {
  joy: {
    src: '/assets/stickers/sticker-joy.png',
    alt: 'Joy, baked fresh daily',
  },
  'scallop-logo': {
    src: '/assets/stickers/sticker-scallop-logo.png',
    alt: 'Cake Crush seal',
  },
  'pancake-tag': {
    src: '/assets/stickers/sticker-pancake-tag.png',
    alt: 'Our cakes, your crush — Since 2016',
  },
  'ribbon-tag': {
    src: '/assets/stickers/sticker-pancake-tag.png',
    alt: 'Our cakes, your crush — Since 2016',
  },
  'blue-stamp': {
    src: '/assets/stickers/sticker-blue-stamp.png',
    alt: 'Cake Crush stamp',
  },
  croissant: {
    src: '/assets/stickers/sticker-croissant.png',
    alt: 'Cake Crush croissant sticker',
  },
  'cherry-slice': {
    src: '/assets/stickers/sticker-cherry-slice.png',
    alt: 'Cake Crush cherry cake sticker',
  },
  'strawberry-slice': {
    src: '/assets/stickers/sticker-strawberry-slice.png',
    alt: 'Cake Crush strawberry cake sticker',
  },
  'lime-seal': {
    src: '/assets/stickers/sticker-lime-seal.png',
    alt: 'Our cakes, your crush seal',
  },
};

export type CakeCrushStickerVariant =
  | 'joy'
  | 'scallop-logo'
  | 'pancake-tag'
  | 'ribbon-tag'
  | 'blue-stamp'
  | 'croissant'
  | 'cherry-slice'
  | 'strawberry-slice'
  | 'lime-seal'
  | 'star-cluster';

/**
 * Official die-cut Cake Crush brand stickers from the Cake Crush ReBranding collection.
 */
export function CakeCrushSticker({
  variant,
  className = '',
}: {
  variant: CakeCrushStickerVariant;
  className?: string;
}) {
  if (variant === 'star-cluster') {
    return (
      <div aria-hidden="true" className={`pointer-events-none select-none ${className}`}>
        <svg viewBox="0 0 68 56" className="w-full h-full drop-shadow-xs">
          <path
            d="M28 4 L32.5 17 L46 17 L35 25 L39 38 L28 30 L17 38 L21 25 L10 17 L23.5 17 Z"
            fill="#000F7F"
          />
          <path
            d="M52 24 L54.6 31.5 L62.5 31.5 L56 36 L58.5 43.5 L52 38.8 L45.5 43.5 L48 36 L41.5 31.5 L49.4 31.5 Z"
            fill="#F0547A"
          />
          <circle cx="13" cy="44" r="4.5" fill="#D6F000" stroke="#000F7F" strokeWidth="1.5" />
        </svg>
      </div>
    );
  }

  const asset = OFFICIAL_STICKER_ASSETS[variant];

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none inline-flex items-center justify-center ${className}`}
    >
      <img
        src={asset.src}
        alt={asset.alt}
        referrerPolicy="no-referrer"
        draggable={false}
        className="w-full h-full object-contain drop-shadow-[0_6px_12px_rgba(0,15,127,0.18)]"
      />
    </div>
  );
}
