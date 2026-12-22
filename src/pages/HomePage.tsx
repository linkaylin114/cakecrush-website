import React from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Clock,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  CATEGORIES,
  OFFICIAL_LOGO_URL,
} from '../data/catalog';
import { STORE_BRANCHES } from '../data/readyCakes';
import { CakeCutoutStage, getCakeStageMeta } from '../components/CakeCutoutStage';
import {
  BlockRibbonDivider,
  CakeCrushSticker,
  EDITORIAL_EASE,
  EditorialReveal,
  ScallopLip,
  SquiggleDivider,
  WashiTape,
} from '../components/EditorialMotion';
import { CakeEventsSection } from '../components/CakeEventsSection';
import { JoinCrushClubSection } from '../components/JoinCrushClubSection';
import studioVnBakerImg from '../assets/images/studio_vn_baker_piping_1795590637498.jpg';

// Showcase all 5 Cake Crush Da Nang stores on Homepage
const HOMEPAGE_STORES = STORE_BRANCHES;

export function HomePage() {
  const { navigate } = useApp();

  const editCategories = CATEGORIES.filter((c) => c.featured).slice(0, 6);

  return (
    <div className="overflow-x-clip -mb-20">
      {/* =====================================================================
          1. HERO — "Sweetness is on its way." Cake Crush Delivery Truck Editorial Collage
         ===================================================================== */}
      <section className="relative bg-editorial-grid pt-4 pb-16 sm:pb-20 lg:pb-24 overflow-hidden">
        {/* Soft Piggy Pink scalloped transition from Header */}
        <ScallopLip className="-mt-4 mb-6 lg:mb-10" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-6 items-center">
            {/* Left Editorial Typography & CTA Column */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: EDITORIAL_EASE }}
              className="lg:col-span-5 space-y-6 relative z-10 text-center lg:text-left"
            >
              <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.18em] text-brand-pink">
                FRESHLY MADE, HAPPILY DELIVERED
              </p>

              <h1 className="text-[clamp(2.25rem,11vw,2.75rem)] sm:text-[3.75rem] lg:text-[4.35rem] font-extrabold tracking-[-0.03em] text-brand-blue leading-[0.98]">
                {/* Two phrases that never split: "Sweetness is" / "on its way." */}
                <span className="whitespace-nowrap">Sweetness is</span>{' '}
                <span className="relative inline-block whitespace-nowrap text-brand-pink italic font-bold">
                  on its way.
                  {/* Subtle playful hand-drawn underline swoosh */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 220 18"
                    fill="none"
                    className="absolute -bottom-2 left-0 w-full h-3.5 text-brand-lime pointer-events-none"
                    preserveAspectRatio="none"
                  >
                    <path
                      d="M4 12 C 58 4, 152 3, 216 10"
                      stroke="currentColor"
                      strokeWidth="5.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h1>

              <p className="text-base sm:text-lg text-text-body leading-relaxed max-w-md pt-1 mx-auto lg:mx-0">
                Chọn chiếc bánh bạn thích, Cake Crush mang chút ngọt ngào đến tận nơi.
              </p>

              {/* Primary & Secondary CTAs */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3.5 pt-2 relative">
                <button
                  type="button"
                  onClick={() => navigate('/banh')}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-brand-blue text-white text-sm font-semibold hover:bg-brand-pink transition-colors whitespace-nowrap shrink-0 shadow-[0_8px_20px_rgba(0,15,127,0.18)]"
                >
                  <span>Đặt bánh trước</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/banh-san')}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-brand-lime text-brand-blue text-sm font-semibold hover:bg-brand-lime-hover transition-colors whitespace-nowrap shrink-0 border border-brand-blue/10"
                >
                  <span>Có sẵn hôm nay</span>
                </button>
              </div>

              {/* Additional Link + Interactive Hand-drawn Looped Arrow toward the Cake Crush Truck */}
              <div className="pt-1 flex items-center justify-center lg:justify-between gap-4 max-w-md mx-auto lg:mx-0">
                <button
                  type="button"
                  onClick={() => navigate('/tu-thiet-ke')}
                  className="group inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue hover:text-brand-pink transition-colors whitespace-nowrap"
                >
                  <span className="border-b border-brand-blue/35 group-hover:border-brand-pink pb-0.5 transition-colors">
                    Tự thiết kế chiếc bánh của bạn
                  </span>
                  <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </button>

                {/* Interactive hand-drawn looped curved arrow (nudges right on hover) */}
                <motion.svg
                  aria-hidden="true"
                  viewBox="0 0 120 62"
                  fill="none"
                  whileHover={{ x: 7, scale: 1.08, rotate: -3 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 16 }}
                  className="hidden lg:block w-28 h-14 text-brand-pink shrink-0 -mr-10 translate-y-2 cursor-pointer"
                >
                  <path
                    d="M6 12 C 20 44, 48 44, 45 24 C 42 10, 27 17, 37 34 C 50 54, 84 48, 111 26"
                    stroke="currentColor"
                    strokeWidth="2.3"
                    strokeLinecap="round"
                  />
                  <path
                    d="M99 23 L 112 25 L 106 37"
                    stroke="currentColor"
                    strokeWidth="2.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </motion.svg>
              </div>
            </motion.div>

            {/* Right Editorial Collage Stage — Continuously Rolling Cake Crush Truck + Interactive Stickers & Patterns */}
            <div className="lg:col-span-7 relative pt-10 pb-8 sm:pt-12 lg:py-8">
              <div className="relative mx-auto max-w-[44rem]">
                {/* Soft decorative pastel blush aura subtly grounding the open collage */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[78%] h-[68%] rounded-full bg-brand-pink-soft/65 blur-2xl"
                />

                {/* Interactive Official Cake Crush "Joy, baked fresh daily" Sticker (pops & reveals mini note on hover) */}
                <motion.button
                  type="button"
                  onClick={() => navigate('/banh-san')}
                  aria-label="Joy, baked fresh daily — Xem bánh tươi có sẵn hôm nay"
                  initial={{ opacity: 0, scale: 0.88, rotate: -10 }}
                  animate={{ opacity: 1, scale: 1, rotate: -8, y: [0, -5, 0] }}
                  whileHover={{ scale: 1.18, rotate: 4, y: -7 }}
                  whileTap={{ scale: 0.96 }}
                  transition={{
                    opacity: { duration: 0.5, delay: 0.2 },
                    scale: { type: 'spring', stiffness: 420, damping: 16 },
                    rotate: { type: 'spring', stiffness: 360, damping: 14 },
                    y: { duration: 4.8, repeat: Infinity, ease: 'easeInOut', delay: 0.7 },
                  }}
                  className="group absolute -top-1 left-2 sm:top-1 sm:left-8 z-30 w-24 sm:w-32 cursor-pointer focus-visible:outline-brand-blue"
                >
                  <CakeCrushSticker
                    variant="joy"
                    className="w-full transition-transform duration-200"
                  />
                  <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-200 absolute left-1/2 -translate-x-1/2 -bottom-5 whitespace-nowrap text-[10px] font-bold text-brand-blue bg-white/95 border border-brand-pink/35 px-2 py-0.5 shadow-xs">
                    Nướng mới mỗi sáng
                  </span>
                </motion.button>

                {/* Interactive Official Cake Crush Croissant Sticker at upper-right */}
                <motion.button
                  type="button"
                  onClick={() => navigate('/banh')}
                  aria-label="Khám phá các dòng bánh Cake Crush"
                  initial={{ opacity: 0, scale: 0.85, rotate: 12 }}
                  animate={{ opacity: 1, scale: 1, rotate: 10, y: [0, -4, 0] }}
                  whileHover={{ scale: 1.24, rotate: -12, y: -6 }}
                  whileTap={{ scale: 0.94 }}
                  transition={{
                    opacity: { duration: 0.5, delay: 0.3 },
                    scale: { type: 'spring', stiffness: 440, damping: 15 },
                    rotate: { type: 'spring', stiffness: 380, damping: 13 },
                    y: { duration: 5.2, repeat: Infinity, ease: 'easeInOut', delay: 1.1 },
                  }}
                  className="hidden sm:block absolute -top-3 right-6 lg:right-8 z-30 w-16 lg:w-20 cursor-pointer"
                >
                  <CakeCrushSticker variant="croissant" className="w-full" />
                </motion.button>

                {/* Interactive Cake Crush Star Pattern Cluster near front bumper */}
                <motion.div
                  aria-hidden="true"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1, rotate: -8 }}
                  whileHover={{ scale: 1.3, rotate: 22, y: -4 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 14 }}
                  className="hidden sm:block absolute left-1 sm:left-4 bottom-20 z-30 w-12 h-10 cursor-pointer"
                >
                  <CakeCrushSticker variant="star-cluster" className="w-full h-full" />
                </motion.div>

                {/* Interactive Hand-drawn "catch us if you can!" Note & Hearts tucked under the rear awning */}
                <motion.button
                  type="button"
                  onClick={() => navigate('/banh-san')}
                  aria-label="Catch us if you can — Xem bánh sẵn hôm nay"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0, rotate: 6 }}
                  whileHover={{ scale: 1.14, rotate: -2, y: -4 }}
                  whileTap={{ scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 16 }}
                  className="group hidden sm:flex flex-col items-center absolute right-0 lg:-right-2 top-[44%] z-30 cursor-pointer select-none"
                >
                  <svg
                    viewBox="0 0 36 32"
                    fill="none"
                    className="w-7 h-6 text-brand-pink mb-0.5 transition-transform duration-200 group-hover:-translate-y-1 group-hover:-rotate-6"
                  >
                    <path
                      d="M17 13 C 17 8, 24 6, 25 11 C 26 16, 17 20, 14 25"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                    <path
                      d="M11 19 L 13.5 26 L 20 23"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span className="font-display italic font-bold text-sm lg:text-[15px] text-brand-blue leading-[1.1] text-center group-hover:text-brand-pink transition-colors">
                    catch us
                    <br />
                    <span className="text-brand-pink group-hover:text-brand-blue transition-colors">
                      if you can!
                    </span>
                  </span>
                  <svg
                    viewBox="0 0 40 24"
                    fill="none"
                    className="w-8 h-5 text-brand-pink mt-1 transition-transform duration-200 group-hover:scale-125"
                  >
                    <path
                      d="M12 18 C 12 18 5 13 5 8.5 C 5 6 7 4.5 9 4.5 C 10.6 4.5 11.5 5.4 12 6.6 C 12.5 5.4 13.4 4.5 15 4.5 C 17 4.5 19 6 19 8.5 C 19 13 12 18 12 18 Z"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M28 19 C 28 19 23.5 15.8 23.5 13 C 23.5 11.4 24.7 10.4 26 10.4 C 27 10.4 27.7 11 28 11.8 C 28.3 11 29 10.4 30 10.4 C 31.3 10.4 32.5 11.4 32.5 13 C 32.5 15.8 28 19 28 19 Z"
                      fill="currentColor"
                      fillOpacity="0.28"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    />
                  </svg>
                </motion.button>

                {/* Main Hero Anchor: Continuously Driving Cake Crush Truck */}
                <motion.div
                  initial={{ opacity: 0, x: 56 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.72, ease: EDITORIAL_EASE }}
                  className="relative z-10 px-1 sm:px-3"
                >
                  {/* Animated Sweet Exhaust Puffs & Motion Breeze Wisps trailing from rear right tailpipe */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute right-2 sm:right-6 bottom-12 sm:bottom-16 z-10 w-16 h-16"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      className="animate-exhaust-1 absolute left-0 bottom-2 w-4 h-4 text-brand-pink"
                    >
                      <path
                        d="M12 19 C12 19 4 13.6 4 8.5 C4 5.9 6.1 4 8.5 4 C10.1 4 11.4 4.9 12 6.2 C12.6 4.9 13.9 4 15.5 4 C17.9 4 20 5.9 20 8.5 C20 13.6 12 19 12 19 Z"
                        fill="currentColor"
                      />
                    </svg>
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      className="animate-exhaust-2 absolute left-1 bottom-4 w-3.5 h-3.5 text-brand-lime"
                    >
                      <circle cx="12" cy="12" r="7" fill="currentColor" stroke="#000F7F" strokeWidth="2" />
                    </svg>
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      className="animate-exhaust-3 absolute left-0 bottom-0 w-3.5 h-3.5 text-brand-blue/75"
                    >
                      <path
                        d="M12 3 L14.2 9.4 L21 12 L14.2 14.6 L12 21 L9.8 14.6 L3 12 L9.8 9.4 Z"
                        fill="currentColor"
                      />
                    </svg>
                  </div>

                  {/* Interactive Hover Wrapper + Continuous Rhythmic Driving Suspension Animation */}
                  <motion.div
                    whileHover={{ scale: 1.028, y: -4 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                    className="group relative cursor-pointer"
                    onClick={() => navigate('/banh-san')}
                    role="button"
                    tabIndex={0}
                    aria-label="Xe bánh Cake Crush — Xem bánh có sẵn hôm nay, sẵn sàng giao ngay"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        navigate('/banh-san');
                      }
                    }}
                  >
                    {/* Playful little comic horn note appearing gently above cab when hovering truck */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none opacity-0 group-hover:opacity-100 -translate-y-1 group-hover:-translate-y-2 transition-all duration-200 hidden sm:inline-block absolute left-[16%] top-[24%] z-30 bg-brand-lime text-brand-blue text-[11px] font-extrabold px-2.5 py-1 border border-brand-blue/25 shadow-sm -rotate-6"
                    >
                      Bíp bíp! Giao bánh ngay
                    </span>

                    <div className="animate-truck-drive">
                      <img
                        src="/assets/cake-crush-truck.png"
                        alt="Xe bánh Cake Crush chở đầy bánh tươi và hộp quà sẵn sàng giao đến tận nơi"
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className="w-full h-auto object-contain select-none drop-shadow-[0_14px_22px_rgba(0,15,127,0.12)]"
                      />
                    </div>
                  </motion.div>

                  {/* Synchronized Grounded Tire Shadow + Continuously Scrolling Editorial Road */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none relative -mt-3 sm:-mt-5 flex flex-col items-center"
                  >
                    <div className="animate-tire-shadow w-[76%] h-4 rounded-full bg-brand-blue/16 blur-md" />

                    {/* Masked Infinite Scrolling Road Track moving left-to-right under the left-facing truck */}
                    <div
                      className="relative w-[92%] h-5 overflow-hidden -mt-0.5"
                      style={{
                        maskImage:
                          'linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)',
                        WebkitMaskImage:
                          'linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)',
                      }}
                    >
                      <div className="animate-road-scroll h-full items-center">
                        {[0, 1].map((seg) => (
                          <svg
                            key={seg}
                            viewBox="0 0 360 20"
                            fill="none"
                            className="w-1/2 h-5 shrink-0"
                            preserveAspectRatio="none"
                          >
                            {/* Main road dashed stripe */}
                            <path
                              d="M0 9 H 360"
                              stroke="#000F7F"
                              strokeOpacity="0.28"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                              strokeDasharray="16 14"
                            />
                            {/* Secondary playful pink speed ticks & road pebbles */}
                            <path
                              d="M24 15 H 44 M 112 15 H 126 M 204 15 H 228 M 302 15 H 316"
                              stroke="#F0547A"
                              strokeOpacity="0.42"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                            />
                            <circle cx="76" cy="15" r="1.6" fill="#000F7F" fillOpacity="0.25" />
                            <circle cx="168" cy="15" r="1.8" fill="#F0547A" fillOpacity="0.4" />
                            <circle cx="268" cy="15" r="1.6" fill="#000F7F" fillOpacity="0.25" />
                          </svg>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>

                {/* Interactive Official Cake Crush Scallop Stamp tucked cleanly at bottom-right */}
                <motion.button
                  type="button"
                  onClick={() => navigate('/banh')}
                  aria-label="Cake Crush — Xem toàn bộ mẫu bánh"
                  initial={{ opacity: 0, scale: 0.85, rotate: -6 }}
                  animate={{ opacity: 1, scale: 1, rotate: -6 }}
                  whileHover={{ scale: 1.24, rotate: 22, y: -4 }}
                  whileTap={{ scale: 0.94 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 14 }}
                  className="hidden sm:block absolute bottom-3 right-6 lg:right-10 z-30 w-16 h-16 cursor-pointer"
                >
                  <CakeCrushSticker variant="scallop-logo" className="w-full h-full" />
                </motion.button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          2A. PLAYFUL LOGO MARQUEE STRIP — Slim Continuous Cake Crush Identity
         ===================================================================== */}
      <div
        aria-label="Cake Crush brand strip"
        className="marquee-wrapper relative bg-[#FFE6EC] border-y border-brand-blue/12 py-2.5 sm:py-3 overflow-hidden select-none"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-20 z-10 bg-gradient-to-r from-[#FFE6EC] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-20 z-10 bg-gradient-to-l from-[#FFE6EC] to-transparent"
        />

        <div className="animate-marquee">
          {[0, 1].map((trackIdx) => (
            <div
              key={trackIdx}
              aria-hidden={trackIdx === 1}
              className="flex items-center shrink-0 gap-6 sm:gap-8 pr-6 sm:pr-8"
            >
              {[0, 1, 2, 3].map((itemIdx) => (
                <React.Fragment key={itemIdx}>
                  <img
                    src={OFFICIAL_LOGO_URL}
                    alt={trackIdx === 0 && itemIdx === 0 ? 'Cake Crush' : ''}
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="h-4 sm:h-5 w-auto object-contain shrink-0"
                  />

                  <svg
                    width="11"
                    height="11"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                    className="shrink-0 text-brand-pink"
                  >
                    <path
                      d="M12 2L14.2 8.2L20.5 6.5L15.8 11.2L22 12L15.8 12.8L20.5 17.5L14.2 15.8L12 22L9.8 15.8L3.5 17.5L8.2 12.8L2 12L8.2 11.2L3.5 6.5L9.8 8.2L12 2Z"
                      fill="currentColor"
                    />
                  </svg>

                  <span className="font-display text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.2em] text-brand-blue/85 whitespace-nowrap">
                    {itemIdx % 2 === 0 ? 'CAKE CRUSH' : 'OUR CAKES, YOUR CRUSH!'}
                  </span>

                  <svg
                    width="10"
                    height="10"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                    className="shrink-0 text-brand-blue/70"
                  >
                    <path
                      d="M12 20.5C12 20.5 4 15.2 4 9.2C4 6.4 6.2 4.3 8.8 4.3C10.4 4.3 11.6 5.2 12 6.2C12.4 5.2 13.6 4.3 15.2 4.3C17.8 4.3 20 6.4 20 9.2C20 15.2 12 20.5 12 20.5Z"
                      fill="currentColor"
                    />
                  </svg>
                </React.Fragment>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* =====================================================================
          2B. BRAND MOOD TYPOGRAPHY STRIP — Compact Editorial Transition Band
         ===================================================================== */}
      <section className="relative bg-brand-blue text-white py-11 sm:py-16 overflow-hidden">
        <svg
          aria-hidden="true"
          viewBox="0 0 120 40"
          fill="none"
          className="pointer-events-none hidden md:block absolute left-8 top-1/2 -translate-y-1/2 w-20 text-brand-pink/35"
        >
          <path
            d="M4 20C14 8 24 8 34 20C44 32 54 32 64 20C74 8 84 8 94 20C104 32 110 28 116 20"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 120 40"
          fill="none"
          className="pointer-events-none hidden md:block absolute right-8 top-1/2 -translate-y-1/2 w-20 text-brand-pink/35"
        >
          <path
            d="M4 20C14 8 24 8 34 20C44 32 54 32 64 20C74 8 84 8 94 20C104 32 110 28 116 20"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-3.5">
          <h2 className="font-display font-extrabold uppercase tracking-[-0.02em] text-[1.6rem] sm:text-4xl lg:text-[3.25rem] leading-[1.12] text-white flex flex-wrap items-center justify-center gap-x-3 sm:gap-x-5 gap-y-2">
            <span>A LITTLE SWEETNESS</span>
            <span
              aria-hidden="true"
              className="inline-flex items-center justify-center text-brand-pink animate-slow-spin"
            >
              <svg viewBox="0 0 32 32" fill="none" className="w-6 h-6 sm:w-9 sm:h-9 lg:w-11 lg:h-11">
                <path
                  d="M16 2V30M2 16H30M6.1 6.1L25.9 25.9M25.9 6.1L6.1 25.9"
                  stroke="currentColor"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <span className="text-[#FFE6EC] italic">A LOT OF JOY.</span>
          </h2>

          <div className="flex items-center justify-center gap-3 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.24em] text-white/60">
            <span className="w-6 sm:w-10 h-px bg-white/25" aria-hidden="true" />
            <span>Cake Crush · Boutique Bakery</span>
            <span className="w-6 sm:w-10 h-px bg-white/25" aria-hidden="true" />
          </div>
        </div>
      </section>

      {/* Bold Homebody-style Squiggle Ribbon Transition into The Cake Edit */}
      <SquiggleDivider topBgColor="#000F7F" bottomBgColor="#FDF7F0" strokeColor="#F0547A" />

      {/* =====================================================================
          3. THE CAKE EDIT — Mixed Editorial Frames (Striped Mat, Taped Print, Arch, Graphic Shadow, Dotted Sheet)
         ===================================================================== */}
      <section className="bg-brand-cream py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <EditorialReveal>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="max-w-xl space-y-2">
                <p className="text-xs font-semibold text-brand-pink">The Cake Edit</p>
                <h2 className="text-3xl sm:text-5xl font-extrabold text-brand-blue tracking-tight leading-[1.06]">
                  Chọn dòng bánh đúng gu của bạn
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/banh')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-brand-blue text-brand-blue text-sm font-semibold hover:bg-brand-blue hover:text-white transition-colors self-start md:self-auto"
              >
                <span>Xem đủ 18 dòng bánh</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </EditorialReveal>

          {/* Asymmetric Mixed-Frame Editorial Collage */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left Spotlight: Bamboche-style Lime-Striped Sharp Mat Poster pinned with Pink Washi Tape */}
            {editCategories[0] && (
              <EditorialReveal className="lg:col-span-5 flex">
                <button
                  type="button"
                  onClick={() => navigate(`/banh?category=${editCategories[0].slug}`)}
                  className="relative w-full group text-left bg-editorial-stripes-lime p-3.5 sm:p-4 border border-brand-blue/15 shadow-lg -rotate-[1deg] hover:rotate-0 transition-transform duration-300 flex flex-col justify-between"
                >
                  <WashiTape
                    color="pink"
                    className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-24 rotate-1 z-20"
                  />

                  <div className="bg-white p-3 sm:p-4 flex-1 flex flex-col justify-between border border-brand-blue/8">
                    <CakeCutoutStage
                      src={editCategories[0].coverImage}
                      alt={editCategories[0].name}
                      backdropTitle={
                        getCakeStageMeta(editCategories[0].name, editCategories[0].id).backdropTitle
                      }
                      backdropKicker={
                        getCakeStageMeta(editCategories[0].name, editCategories[0].id)
                          .backdropKicker
                      }
                      tone="cream"
                      pattern="disc"
                      posterSize="md"
                      aspectClassName="aspect-[4/3.6]"
                    />
                    <div className="pt-5 px-1 pb-1 space-y-2">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="text-2xl font-extrabold text-brand-blue group-hover:text-brand-pink transition-colors">
                          {editCategories[0].name}
                        </h3>
                        <span className="w-9 h-9 rounded-full bg-brand-blue text-white flex items-center justify-center shrink-0 group-hover:bg-brand-pink transition-colors">
                          <ArrowUpRight className="w-4 h-4" />
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-brand-pink">
                        {editCategories[0].subtypesLabel}
                      </p>
                      <p className="text-sm text-text-body/85 leading-relaxed">
                        {editCategories[0].shortDescription}
                      </p>
                    </div>
                  </div>
                </button>
              </EditorialReveal>
            )}

            {/* Right 4 Category Tiles — 4 Contrasting Editorial Frame Styles */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
              {editCategories.slice(1, 5).map((cat, idx) => {
                const meta = getCakeStageMeta(cat.name, cat.id);

                // Style 0: Sharp Taped Polaroid Print
                if (idx === 0) {
                  return (
                    <EditorialReveal key={cat.id} delay={0.06} className="flex">
                      <button
                        type="button"
                        onClick={() => navigate(`/banh?category=${cat.slug}`)}
                        className="relative w-full group text-left bg-white p-3 pb-4 border border-brand-blue/12 shadow-md hover:-translate-y-1 transition-all flex flex-col justify-between"
                      >
                        <WashiTape
                          color="pink"
                          className="absolute -top-2.5 right-5 w-16 h-4 rotate-[16deg] z-20"
                        />
                        <CakeCutoutStage
                          src={cat.coverImage}
                          alt={cat.name}
                          backdropTitle={meta.backdropTitle}
                          backdropKicker={meta.backdropKicker}
                          tone="blush"
                          pattern={meta.pattern}
                          posterSize="sm"
                          aspectClassName="aspect-[16/11]"
                        />
                        <div className="pt-4 px-1 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-lg font-extrabold text-brand-blue group-hover:text-brand-pink transition-colors">
                              {cat.name}
                            </h3>
                            <ArrowUpRight className="w-4 h-4 text-brand-blue/60 group-hover:text-brand-pink shrink-0" />
                          </div>
                          <p className="text-xs text-text-muted line-clamp-1">{cat.subtypesLabel}</p>
                        </div>
                      </button>
                    </EditorialReveal>
                  );
                }

                // Style 1: Pastry Window Arch (top arched, sharp flat base)
                if (idx === 1) {
                  return (
                    <EditorialReveal key={cat.id} delay={0.12} className="flex">
                      <button
                        type="button"
                        onClick={() => navigate(`/banh?category=${cat.slug}`)}
                        className="w-full group text-left rounded-t-[6.5rem] rounded-b-none bg-brand-pink-soft/90 p-3.5 border border-brand-pink/30 hover:bg-[#FFD9E3] transition-colors flex flex-col justify-between"
                      >
                        <CakeCutoutStage
                          src={cat.coverImage}
                          alt={cat.name}
                          backdropTitle={meta.backdropTitle}
                          backdropKicker={meta.backdropKicker}
                          tone="cream"
                          pattern={meta.pattern}
                          posterSize="sm"
                          aspectClassName="aspect-[16/11]"
                          className="rounded-t-[5.5rem] rounded-b-none"
                        />
                        <div className="pt-4 px-1.5 pb-1 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-lg font-extrabold text-brand-blue group-hover:text-brand-pink transition-colors">
                              {cat.name}
                            </h3>
                            <ArrowUpRight className="w-4 h-4 text-brand-blue/60 group-hover:text-brand-pink shrink-0" />
                          </div>
                          <p className="text-xs text-text-muted line-clamp-1">{cat.subtypesLabel}</p>
                        </div>
                      </button>
                    </EditorialReveal>
                  );
                }

                // Style 2: Bold Graphic Offset Shadow Card (sharp square, neo-editorial)
                if (idx === 2) {
                  return (
                    <EditorialReveal key={cat.id} delay={0.18} className="flex">
                      <button
                        type="button"
                        onClick={() => navigate(`/banh?category=${cat.slug}`)}
                        className="w-full group text-left bg-white p-3.5 border-2 border-brand-blue shadow-[6px_6px_0_#000F7F] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[4px_4px_0_#F0547A] transition-all flex flex-col justify-between"
                      >
                        <CakeCutoutStage
                          src={cat.coverImage}
                          alt={cat.name}
                          backdropTitle={meta.backdropTitle}
                          backdropKicker={meta.backdropKicker}
                          tone="powder"
                          pattern={meta.pattern}
                          posterSize="sm"
                          aspectClassName="aspect-[16/11]"
                        />
                        <div className="pt-4 px-1 pb-0.5 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-lg font-extrabold text-brand-blue group-hover:text-brand-pink transition-colors">
                              {cat.name}
                            </h3>
                            <ArrowUpRight className="w-4 h-4 text-brand-blue group-hover:text-brand-pink shrink-0" />
                          </div>
                          <p className="text-xs text-text-muted line-clamp-1">{cat.subtypesLabel}</p>
                        </div>
                      </button>
                    </EditorialReveal>
                  );
                }

                // Style 3: Dotted Paper Scrapbook Sheet with Pushpin Accent
                return (
                  <EditorialReveal key={cat.id} delay={0.24} className="flex">
                    <button
                      type="button"
                      onClick={() => navigate(`/banh?category=${cat.slug}`)}
                      className="relative w-full group text-left bg-editorial-dots-pink p-3.5 border border-dashed border-brand-pink/55 hover:border-brand-blue transition-colors flex flex-col justify-between"
                    >
                      {/* Pushpin tack at top center */}
                      <span
                        aria-hidden="true"
                        className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-brand-blue border-2 border-brand-lime shadow-sm z-20"
                      />
                      <CakeCutoutStage
                        src={cat.coverImage}
                        alt={cat.name}
                        backdropTitle={meta.backdropTitle}
                        backdropKicker={meta.backdropKicker}
                        tone="blush"
                        pattern={meta.pattern}
                        posterSize="sm"
                        aspectClassName="aspect-[16/11]"
                      />
                      <div className="pt-4 px-1 pb-0.5 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-lg font-extrabold text-brand-blue group-hover:text-brand-pink transition-colors">
                            {cat.name}
                          </h3>
                          <ArrowUpRight className="w-4 h-4 text-brand-blue/60 group-hover:text-brand-pink shrink-0" />
                        </div>
                        <p className="text-xs text-text-muted line-clamp-1">{cat.subtypesLabel}</p>
                      </div>
                    </button>
                  </EditorialReveal>
                );
              })}
            </div>
          </div>

          {/* Quiet horizontal quick-jump line for remaining popular flavors */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-brand-blue/10 text-sm">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-text-muted">
              <span className="font-semibold text-brand-blue">Còn nhiều vị đặc trưng khác:</span>
              {CATEGORIES.slice(5, 11).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => navigate(`/banh?category=${cat.slug}`)}
                  className="hover:text-brand-pink transition-colors font-medium"
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Nectar-style Two-Row Architectural Block Ribbon Transition into Make It Yours */}
      <BlockRibbonDivider colorA="#000F7F" colorB="#FFE6EC" colorC="#F0547A" />

      {/* =====================================================================
          4. MAKE IT YOURS — Crisp White Left + Pink Pinstripe Pinboard Right
         ===================================================================== */}
      <section className="bg-white border-t border-border-subtle/70">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12">
          {/* Left Content Column */}
          <EditorialReveal className="lg:col-span-6 px-6 py-16 sm:px-10 lg:px-12 lg:py-24 flex flex-col justify-center space-y-7">
            <div className="space-y-3">
              <p className="text-xs font-semibold text-brand-pink">Made Just For You</p>
              <h2 className="text-3xl sm:text-5xl font-extrabold text-brand-blue tracking-tight leading-[1.05]">
                Mỗi dịp đặc biệt, một chiếc bánh thật riêng.
              </h2>
              <p className="text-sm sm:text-base text-text-muted leading-relaxed max-w-lg">
                Từ ý tưởng nhỏ xinh đến những buổi tiệc đáng nhớ, Cake Crush cùng bạn tạo nên chiếc bánh phù hợp với từng khoảnh khắc.
              </p>
            </div>

            {/* 3 Playful Stamp-Style Step Tiles (Nectar-inspired varied shapes) */}
            <div className="grid grid-cols-3 gap-3.5 max-w-lg">
              <div className="bg-brand-pink-soft border border-dashed border-brand-pink/55 p-3.5 sm:p-4 -rotate-1 space-y-1">
                <span className="block text-xl font-extrabold text-brand-blue tabular-nums">01</span>
                <span className="block text-xs font-bold text-brand-blue">Chọn cốt & size</span>
                <span className="block text-[11px] text-text-muted leading-snug">
                  Vừa vặn bữa tiệc
                </span>
              </div>
              <div className="bg-brand-lime border border-brand-blue/20 p-3.5 sm:p-4 rotate-1 shadow-[3px_3px_0_#000F7F] space-y-1">
                <span className="block text-xl font-extrabold text-brand-blue tabular-nums">02</span>
                <span className="block text-xs font-bold text-brand-blue">Gửi ý tưởng riêng</span>
                <span className="block text-[11px] text-brand-blue/80 leading-snug">
                  Màu sắc & chi tiết
                </span>
              </div>
              <div className="bg-brand-blue border border-dashed border-brand-lime/60 p-3.5 sm:p-4 -rotate-1 space-y-1">
                <span className="block text-xl font-extrabold text-brand-lime tabular-nums">03</span>
                <span className="block text-xs font-bold text-white">Hoàn thiện cùng tiệm</span>
                <span className="block text-[11px] text-white/75 leading-snug">
                  Chăm chút từng nét
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate('/tu-thiet-ke')}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-brand-blue text-white text-sm font-semibold hover:bg-brand-pink transition-colors"
              >
                <Sparkles className="w-4 h-4 text-brand-lime" />
                <span>Tự thiết kế bánh</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/lien-he?topic=event')}
                className="px-4 py-3 text-sm font-semibold text-brand-blue hover:text-brand-pink transition-colors"
              >
                Tư vấn bánh sự kiện →
              </button>
            </div>
          </EditorialReveal>

          {/* Right Pink Pinstripe Pinboard Photo — Clean Taped Corners */}
          <div className="lg:col-span-6 bg-editorial-stripes px-6 py-16 sm:px-12 lg:py-22 flex items-center justify-center">
            <EditorialReveal delay={0.1} className="relative w-full max-w-md">
              {/* Crisp Sharp Taped Photo Frame */}
              <div className="relative bg-white p-3.5 shadow-[0_18px_36px_rgba(0,15,127,0.16)] -rotate-[1.5deg] hover:rotate-0 transition-transform duration-300 border border-brand-blue/10">
                {/* Opposite Corner Crimson-Pink Washi Tapes */}
                <WashiTape
                  color="pink"
                  className="absolute -top-2.5 -right-5 w-24 rotate-[32deg] z-20"
                />
                <WashiTape
                  color="pink"
                  className="absolute -bottom-2.5 -left-5 w-24 rotate-[26deg] z-20"
                />

                <div className="relative aspect-[4/4.1] overflow-hidden bg-brand-cream">
                  <img
                    src={studioVnBakerImg}
                    alt="Thợ bánh Cake Crush trang trí thủ công chiếc bánh theo ý tưởng riêng"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center transition-transform duration-500 hover:scale-[1.03]"
                  />
                </div>

                <div className="pt-4 pb-1 px-1 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold text-brand-blue">
                      Phác họa theo ý tưởng riêng
                    </p>
                    <p className="text-[11px] text-text-muted">
                      Tùy chọn sắc màu & chi tiết yêu thích
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/tu-thiet-ke')}
                    className="px-3.5 py-2 rounded-full bg-brand-lime text-brand-blue text-xs font-bold hover:bg-brand-lime-hover transition-colors shrink-0"
                  >
                    Thử ngay
                  </button>
                </div>
              </div>
            </EditorialReveal>
          </div>
        </div>
      </section>

      {/* =====================================================================
          5B. CAKE EVENTS — Centered Editorial Poster Collage & What's Included?
         ===================================================================== */}
      <CakeEventsSection />

      {/* =====================================================================
          7. JOIN THE CRUSH CLUB — Nectar-Inspired Pink Gingham Social Section
         ===================================================================== */}
      <JoinCrushClubSection />

      {/* Smooth Organic Wave Divider from Join the Crush Club (Pink Gingham) into Our Stores (Dark Imperial Blue) */}
      <div className="relative -mt-10 sm:-mt-16" aria-hidden="true">
        <svg
          viewBox="0 0 1440 72"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-10 sm:h-16 block"
          preserveAspectRatio="none"
        >
          <path
            d="M0 32C240 80 480 0 720 36C960 72 1200 8 1440 40V72H0V32Z"
            fill="#000F7F"
          />
        </svg>
      </div>

      {/* =====================================================================
          8. OUR STORES — All 5 Cake Crush Stores on Dark Imperial Blue
         ===================================================================== */}
      <section className="bg-brand-blue text-white pt-10 pb-20 sm:pt-14 sm:pb-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <EditorialReveal>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <p className="text-xs font-semibold text-brand-lime">Our Stores</p>
                <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-[1.06]">
                  Ghé 5 cửa hàng <span className="whitespace-nowrap">Cake Crush</span> tại Đà Nẵng
                </h2>
                <p className="text-sm sm:text-base text-white/75 leading-relaxed">
                  Kiểm tra tủ bánh sẵn theo từng cửa hàng, hẹn giờ ghé lấy hoặc đặt ship tận nơi ngay hôm nay.
                </p>
              </div>

              <button
                type="button"
                onClick={() => navigate('/banh-san')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brand-lime text-brand-blue text-sm font-bold hover:bg-brand-lime-hover transition-colors self-start md:self-auto shrink-0"
              >
                <span>Xem tủ bánh sẵn tất cả chi nhánh</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </EditorialReveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            {HOMEPAGE_STORES.map((store, idx) => (
              <EditorialReveal key={store.id} delay={idx * 0.06} className="flex">
                <div className="w-full bg-white/7 border border-white/20 p-5 flex flex-col justify-between gap-5 hover:bg-white/12 hover:border-brand-lime/70 transition-colors">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold text-brand-lime tabular-nums truncate">
                        0{idx + 1} · {store.area}
                      </span>
                      <MapPin className="w-4 h-4 text-brand-pink shrink-0" />
                    </div>
                    <h3 className="text-lg font-bold text-white leading-snug">
                      {store.shortName}
                    </h3>
                    <p className="text-[13px] text-white/85 leading-relaxed">{store.address}</p>
                    <p className="text-xs text-white/65 flex items-center gap-1.5 tabular-nums pt-1">
                      <Clock className="w-3.5 h-3.5 text-brand-lime shrink-0" />
                      <span>{store.hours} mỗi ngày</span>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate(`/banh-san?branch=${store.id}`)}
                    className="inline-flex items-center justify-between w-full pt-3.5 border-t border-dashed border-white/20 text-xs font-bold text-brand-lime hover:text-white transition-colors"
                  >
                    <span>Xem bánh sẵn tại đây</span>
                    <ArrowUpRight className="w-4 h-4 shrink-0" />
                  </button>
                </div>
              </EditorialReveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
