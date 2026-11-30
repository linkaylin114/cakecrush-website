import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { CategoryId } from '../types/cake';
import { BakeryLoader } from './BakeryLoader';

export type StageTone = 'blush' | 'cream' | 'powder' | 'rose' | 'blue';
export type StagePattern = 'disc' | 'diagonal' | 'halo';

interface CakeCutoutStageProps {
  src: string;
  alt: string;
  /** Short editorial title layered behind the top crown of the cutout cake (Ref 3, 4, 5) */
  backdropTitle?: string;
  /** Short flavor / ingredient kicker above the backdrop title */
  backdropKicker?: string;
  /** Uniform synchronized background tone */
  tone?: StageTone;
  /** Subtle geometric shape behind the cutout cake (Ref 1, 2, 4) */
  pattern?: StagePattern;
  aspectClassName?: string;
  className?: string;
  imageClassName?: string;
  /** Larger display scale for Hero / Product Detail poster stages */
  posterSize?: 'sm' | 'md' | 'lg';
  muted?: boolean;
  /** Enable subtle multi-plane scroll-linked parallax (used on Catalog product cards) */
  enableParallax?: boolean;
  /** Maximum ±px vertical travel for foreground cake parallax (default 12px) */
  parallaxDepth?: number;
  onClick?: () => void;
  children?: React.ReactNode;
}

const TONE_STYLES: Record<
  StageTone,
  {
    bg: string;
    titleColor: string;
    kickerColor: string;
    shapeBg: string;
  }
> = {
  blush: {
    bg: 'bg-[#FFE6EC]',
    titleColor: 'text-white',
    kickerColor: 'text-brand-pink/80',
    shapeBg: 'bg-white/60',
  },
  cream: {
    bg: 'bg-[#FBF1E6]',
    titleColor: 'text-brand-pink/22',
    kickerColor: 'text-brand-blue/55',
    shapeBg: 'bg-[#FFE6EC]',
  },
  powder: {
    bg: 'bg-[#EDF1FF]',
    titleColor: 'text-brand-blue/16',
    kickerColor: 'text-brand-blue/60',
    shapeBg: 'bg-white/75',
  },
  rose: {
    bg: 'bg-[#F8D6E0]',
    titleColor: 'text-white/95',
    kickerColor: 'text-brand-blue/70',
    shapeBg: 'bg-brand-pink/15',
  },
  blue: {
    bg: 'bg-brand-blue',
    titleColor: 'text-white/20',
    kickerColor: 'text-brand-lime/90',
    shapeBg: 'bg-white/10',
  },
};

export function getCakeStageMeta(
  name: string,
  categoryId?: CategoryId
): { backdropTitle: string; backdropKicker: string; pattern: StagePattern } {
  const cleanName = name.replace(/\s*\([^)]*\)\s*/g, '').trim();

  switch (categoryId) {
    case 'FRESH_CREAM':
      return {
        backdropTitle: 'FRESH CREAM',
        backdropKicker: 'Kem sữa tươi · Dâu tây',
        pattern: 'disc',
      };
    case 'MINI':
      return {
        backdropTitle: 'MINI BENTO',
        backdropKicker: 'Nhỏ xinh · Viết chữ riêng',
        pattern: 'halo',
      };
    case 'MOUSSE':
      return {
        backdropTitle: 'MOUSSE',
        backdropKicker: 'Trái cây tươi · Mát mịn',
        pattern: 'diagonal',
      };
    case 'TIRAMISU':
      return {
        backdropTitle: 'TIRAMISU',
        backdropKicker: 'Mascarpone · Cacao Ý',
        pattern: 'diagonal',
      };
    case 'BLTM':
      return {
        backdropTitle: 'TRỨNG MUỐI',
        backdropKicker: 'Sốt phô mai · Chà bông',
        pattern: 'disc',
      };
    case 'SALTED_COFFEE':
      return {
        backdropTitle: 'CÀ PHÊ MUỐI',
        backdropKicker: 'Espresso · Kem muối mịn',
        pattern: 'halo',
      };
    case 'COCONUT_COFFEE':
      return {
        backdropTitle: 'CÀ PHÊ DỪA',
        backdropKicker: 'Cốt dừa · Cà phê rang',
        pattern: 'disc',
      };
    case 'CHOCOLATE':
      return {
        backdropTitle: 'CHOCOLATE',
        backdropKicker: 'Socola Bỉ · Cherry tươi',
        pattern: 'diagonal',
      };
    case 'MATCHA':
      return {
        backdropTitle: 'UJI MATCHA',
        backdropKicker: 'Trà xanh Nhật · Dâu tươi',
        pattern: 'disc',
      };
    case 'OOLONG':
      return {
        backdropTitle: 'Ô LONG',
        backdropKicker: 'Trà Ô Long · Trái cây',
        pattern: 'halo',
      };
    case 'CHOCOMINT':
      return {
        backdropTitle: 'CHOCOMINT',
        backdropKicker: 'Bạc hà mát · Socola',
        pattern: 'diagonal',
      };
    case 'RED_VELVET':
      return {
        backdropTitle: 'RED VELVET',
        backdropKicker: 'Đỏ nhung · Cream Cheese',
        pattern: 'halo',
      };
    case 'BURNT_CHEESE':
      return {
        backdropTitle: 'BASQUE',
        backdropKicker: 'Phô mai nướng caramel',
        pattern: 'disc',
      };
    case 'LEMON_CHEESE':
      return {
        backdropTitle: 'LEMON',
        backdropKicker: 'Chanh vàng · Phô mai',
        pattern: 'halo',
      };
    case 'CUPCAKE':
      return {
        backdropTitle: 'CUPCAKE',
        backdropKicker: 'Set tiệc nhỏ gọn',
        pattern: 'disc',
      };
    case 'CREAM_PUFF':
      return {
        backdropTitle: 'SU KEM',
        backdropKicker: 'Vỏ giòn · Kem lạnh',
        pattern: 'halo',
      };
    case 'PANNA_COTTA':
      return {
        backdropTitle: 'PANNA COTTA',
        backdropKicker: 'Mềm mịn · Sốt trái cây',
        pattern: 'diagonal',
      };
    case 'COMBO':
      return {
        backdropTitle: 'TEA COMBO',
        backdropKicker: 'Tiệc trà · Mix nhiều vị',
        pattern: 'disc',
      };
    default:
      return {
        backdropTitle: cleanName.toUpperCase(),
        backdropKicker: 'Cake Crush Studio',
        pattern: 'disc',
      };
  }
}

function getStageLayoutClasses(posterSize: 'sm' | 'md' | 'lg', hasParallax: boolean) {
  const titleSizeClass =
    posterSize === 'lg'
      ? 'text-[2.6rem] sm:text-[3.4rem] lg:text-[3.8rem]'
      : posterSize === 'sm'
        ? 'text-[1.45rem] sm:text-[1.7rem]'
        : 'text-[1.95rem] sm:text-[2.25rem]';

  const kickerSizeClass =
    posterSize === 'lg'
      ? 'text-xs sm:text-sm'
      : posterSize === 'sm'
        ? 'text-[9px]'
        : 'text-[10px] sm:text-[11px]';

  const imgPaddingClass =
    posterSize === 'lg'
      ? 'pt-14 sm:pt-16 pb-4 px-5 sm:px-8'
      : posterSize === 'sm'
        ? 'pt-7 pb-2 px-3'
        : hasParallax
          ? 'pt-11 pb-4 px-4'
          : 'pt-10 pb-3 px-4';

  return { titleSizeClass, kickerSizeClass, imgPaddingClass };
}

function ParallaxCakeCutoutStage({
  src,
  alt,
  backdropTitle,
  backdropKicker,
  tone = 'blush',
  pattern = 'disc',
  aspectClassName = 'aspect-[4/3.5]',
  className = '',
  imageClassName = '',
  posterSize = 'md',
  muted = false,
  parallaxDepth = 12,
  onClick,
  children,
}: CakeCutoutStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const palette = TONE_STYLES[tone];
  const { titleSizeClass, kickerSizeClass, imgPaddingClass } = getStageLayoutClasses(
    posterSize,
    true
  );

  useEffect(() => {
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ['start end', 'end start'],
  });

  const depth = prefersReducedMotion ? 0 : parallaxDepth;
  const cakeY = useTransform(scrollYProgress, [0, 1], [-depth, depth]);
  const titleY = useTransform(
    scrollYProgress,
    [0, 1],
    [Math.round(depth * 0.75), -Math.round(depth * 0.75)]
  );
  const shapeY = useTransform(
    scrollYProgress,
    [0, 1],
    [Math.round(depth * 0.5), -Math.round(depth * 0.5)]
  );
  const orbY = useTransform(
    scrollYProgress,
    [0, 1],
    [Math.round(depth * 0.95), -Math.round(depth * 0.95)]
  );
  const shadowScaleX = useTransform(
    scrollYProgress,
    [0, 0.5, 1],
    prefersReducedMotion ? [1, 1, 1] : [0.95, 1.03, 0.96]
  );

  return (
    <div
      ref={stageRef}
      onClick={onClick}
      className={`relative overflow-hidden select-none ${palette.bg} ${aspectClassName} ${className}`}
    >
      {/* Subtle geometric accent counter-drifting behind the cake */}
      {pattern === 'disc' && (
        <motion.div
          aria-hidden="true"
          style={{ y: shapeY }}
          className={`pointer-events-none absolute left-1/2 top-[56%] -translate-x-1/2 -translate-y-1/2 w-[68%] aspect-square rounded-full will-change-transform ${palette.shapeBg}`}
        />
      )}
      {pattern === 'diagonal' && (
        <motion.div
          aria-hidden="true"
          style={{ y: shapeY }}
          className={`pointer-events-none absolute -inset-x-8 top-[44%] h-[38%] -rotate-12 will-change-transform ${palette.shapeBg}`}
        />
      )}
      {pattern === 'halo' && (
        <>
          <motion.div
            aria-hidden="true"
            style={{ y: shapeY }}
            className={`pointer-events-none absolute left-1/2 top-[58%] -translate-x-1/2 -translate-y-1/2 w-[62%] aspect-square rounded-full will-change-transform ${palette.shapeBg}`}
          />
          <motion.div
            aria-hidden="true"
            style={{ y: orbY }}
            className="pointer-events-none absolute right-[12%] top-[24%] w-10 h-10 rounded-full bg-brand-lime/55 will-change-transform"
          />
        </>
      )}

      {/* Editorial title & cake details counter-drifting gently behind the cake crown */}
      {(backdropKicker || backdropTitle) && (
        <motion.div
          aria-hidden="true"
          style={{ y: titleY }}
          className="pointer-events-none absolute inset-x-3 top-3 sm:top-4 z-0 text-center flex flex-col items-center will-change-transform"
        >
          {backdropKicker && (
            <span
              className={`font-semibold tracking-[0.14em] uppercase ${kickerSizeClass} ${palette.kickerColor}`}
            >
              {backdropKicker}
            </span>
          )}
          {backdropTitle && (
            <span
              className={`font-display font-extrabold tracking-[-0.04em] leading-[0.94] mt-0.5 whitespace-nowrap ${titleSizeClass} ${palette.titleColor}`}
            >
              {backdropTitle}
            </span>
          )}
        </motion.div>
      )}

      {/* Soft grounded studio contact shadow breathing gently with scroll */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX: shadowScaleX }}
        className="pointer-events-none absolute bottom-[7%] left-1/2 -translate-x-1/2 w-[62%] h-4 rounded-full blur-sm bg-brand-blue/18 z-[5] will-change-transform"
      />

      {/* Playful assembling cake slices loader while image decodes */}
      {!loaded && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[15] flex items-center justify-center pt-6"
        >
          <BakeryLoader variant="cake-slices" size={posterSize === 'sm' ? 'sm' : 'md'} />
        </div>
      )}

      {/* Foreground transparent cutout cake gliding smoothly with scroll */}
      <motion.div
        style={{ y: cakeY }}
        className={`relative z-10 w-full h-full flex items-end justify-center will-change-transform ${imgPaddingClass}`}
      >
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          decoding="async"
          loading="lazy"
          draggable={false}
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(true)}
          className={`w-full h-full object-contain object-bottom drop-shadow-[0_14px_18px_rgba(0,15,127,0.16)] transition-[transform,opacity] duration-500 ${
            loaded ? 'opacity-100' : 'opacity-0'
          } ${
            muted ? 'grayscale-[45%] opacity-85' : 'group-hover:-translate-y-1.5 group-hover:scale-[1.05]'
          } ${imageClassName}`}
        />
      </motion.div>

      {children}
    </div>
  );
}

function StaticCakeCutoutStage({
  src,
  alt,
  backdropTitle,
  backdropKicker,
  tone = 'blush',
  pattern = 'disc',
  aspectClassName = 'aspect-[4/3.5]',
  className = '',
  imageClassName = '',
  posterSize = 'md',
  muted = false,
  onClick,
  children,
}: CakeCutoutStageProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  const palette = TONE_STYLES[tone];
  const { titleSizeClass, kickerSizeClass, imgPaddingClass } = getStageLayoutClasses(
    posterSize,
    false
  );

  return (
    <div
      onClick={onClick}
      className={`relative overflow-hidden select-none ${palette.bg} ${aspectClassName} ${className}`}
    >
      {/* Subtle geometric accent behind the cake (Ref 1, 2, 4) */}
      {pattern === 'disc' && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute left-1/2 top-[56%] -translate-x-1/2 -translate-y-1/2 w-[68%] aspect-square rounded-full ${palette.shapeBg}`}
        />
      )}
      {pattern === 'diagonal' && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-x-8 top-[44%] h-[38%] -rotate-12 ${palette.shapeBg}`}
        />
      )}
      {pattern === 'halo' && (
        <>
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute left-1/2 top-[58%] -translate-x-1/2 -translate-y-1/2 w-[62%] aspect-square rounded-full ${palette.shapeBg}`}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-[12%] top-[24%] w-10 h-10 rounded-full bg-brand-lime/55"
          />
        </>
      )}

      {/* Editorial title & cake details positioned BEHIND the top of the cutout cake (Ref 3, 4, 5) */}
      {(backdropKicker || backdropTitle) && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-3 top-3 sm:top-4 z-0 text-center flex flex-col items-center"
        >
          {backdropKicker && (
            <span
              className={`font-semibold tracking-[0.14em] uppercase ${kickerSizeClass} ${palette.kickerColor}`}
            >
              {backdropKicker}
            </span>
          )}
          {backdropTitle && (
            <span
              className={`font-display font-extrabold tracking-[-0.04em] leading-[0.94] mt-0.5 whitespace-nowrap ${titleSizeClass} ${palette.titleColor}`}
            >
              {backdropTitle}
            </span>
          )}
        </div>
      )}

      {/* Soft grounded studio contact shadow beneath the cutout cake */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[7%] left-1/2 -translate-x-1/2 w-[62%] h-5 rounded-full blur-md bg-brand-blue/18 z-[5]"
      />

      {/* Playful assembling cake slices loader while image decodes */}
      {!loaded && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[15] flex items-center justify-center pt-6"
        >
          <BakeryLoader variant="cake-slices" size={posterSize === 'sm' ? 'sm' : 'md'} />
        </div>
      )}

      {/* Foreground transparent cutout cake overlapping the lower edge of the display title */}
      <div
        className={`relative z-10 w-full h-full flex items-end justify-center ${imgPaddingClass}`}
      >
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          decoding="async"
          loading="lazy"
          draggable={false}
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(true)}
          className={`w-full h-full object-contain object-bottom drop-shadow-[0_14px_18px_rgba(0,15,127,0.16)] transition-[transform,opacity] duration-500 ${
            loaded ? 'opacity-100' : 'opacity-0'
          } ${
            muted ? 'grayscale-[45%] opacity-85' : 'group-hover:-translate-y-1.5 group-hover:scale-[1.05]'
          } ${imageClassName}`}
        />
      </div>

      {children}
    </div>
  );
}

export function CakeCutoutStage(props: CakeCutoutStageProps) {
  if (props.enableParallax) {
    return <ParallaxCakeCutoutStage {...props} />;
  }
  return <StaticCakeCutoutStage {...props} />;
}
