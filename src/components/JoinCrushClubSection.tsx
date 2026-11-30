import React from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  BlockRibbonDivider,
  CakeCrushSticker,
  EDITORIAL_EASE,
  EditorialReveal,
  ScallopLip,
  WashiTape,
} from './EditorialMotion';

function FacebookGlyph({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M13.5 21v-7.6h2.55l.38-2.96H13.5V8.55c0-.86.24-1.44 1.47-1.44h1.57V4.46c-.27-.04-1.2-.12-2.29-.12-2.26 0-3.81 1.38-3.81 3.92v2.18H7.88v2.96h2.56V21h3.06z" />
    </svg>
  );
}

function normalizeExternalUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return 'https://www.facebook.com/cakecrush47';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function JoinCrushClubSection() {
  const { socialSettings } = useApp();
  const facebookHref = normalizeExternalUrl(socialSettings.facebookUrl);

  return (
    <section
      aria-label="Join the Crush Club"
      className="relative bg-crush-gingham overflow-hidden"
    >
      {/* Crisp Dark Imperial Blue scalloped drop from Our Stores into Pink Gingham */}
      <ScallopLip color="#000F7F" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
        <EditorialReveal>
          <div className="relative mx-auto max-w-4xl">
            {/* Desktop Left Tucked Social Polaroid — Crush Club Box */}
            <motion.div
              whileHover={{ rotate: -2, y: -6, scale: 1.04 }}
              transition={{ type: 'spring', stiffness: 360, damping: 18 }}
              className="hidden lg:block absolute -left-14 bottom-8 z-20 w-40 bg-white p-2 pb-3.5 border border-brand-blue/15 shadow-[0_14px_28px_rgba(0,15,127,0.16)] -rotate-6"
            >
              <WashiTape
                color="lime"
                className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-14 h-3.5 rotate-3 z-20"
              />
              <div className="aspect-square overflow-hidden bg-brand-cream">
                <img
                  src="/assets/aistudio/image_b64d555b.png"
                  alt="Hộp bánh phiên bản Crush Club"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <p className="mt-2 text-[10px] font-bold text-brand-blue text-center leading-tight">
                Crush Club Box
              </p>
            </motion.div>

            {/* Desktop Right Tucked Social Polaroid — Tin Cakes */}
            <motion.div
              whileHover={{ rotate: 1, y: -6, scale: 1.04 }}
              transition={{ type: 'spring', stiffness: 360, damping: 18 }}
              className="hidden lg:block absolute -right-14 top-8 z-20 w-40 bg-white p-2 pb-3.5 border border-brand-blue/15 shadow-[0_14px_28px_rgba(0,15,127,0.16)] rotate-6"
            >
              <WashiTape
                color="pink"
                className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-14 h-3.5 -rotate-3 z-20"
              />
              <div className="aspect-square overflow-hidden bg-brand-cream">
                <img
                  src="/assets/aistudio/image_d2b4ca1b.png"
                  alt="Bánh hộp thiếc trái cây tươi Cake Crush"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <p className="mt-2 text-[10px] font-bold text-brand-blue text-center leading-tight">
                Fresh Tin Cakes
              </p>
            </motion.div>

            {/* Central Warm-Cream Editorial Invitation Frame (Nectar-inspired) */}
            <div className="relative bg-brand-cream-soft rounded-[2rem] border-2 border-brand-blue px-6 py-11 sm:px-12 sm:py-14 lg:px-20 lg:py-16 shadow-[0_22px_50px_rgba(0,15,127,0.16)] overflow-hidden">
              {/* Subtle Inner Decorative Stickers inside margins on md+ */}
              <motion.div
                whileHover={{ scale: 1.14, rotate: 4 }}
                transition={{ type: 'spring', stiffness: 400, damping: 16 }}
                className="hidden md:block absolute top-7 left-7 lg:left-10 w-24 lg:w-28 -rotate-8 z-10"
              >
                <CakeCrushSticker variant="joy" className="w-full" />
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.16, rotate: -10 }}
                transition={{ type: 'spring', stiffness: 400, damping: 16 }}
                className="hidden md:block absolute bottom-8 left-12 lg:left-24 w-14 lg:w-16 rotate-6 z-10"
              >
                <CakeCrushSticker variant="cherry-slice" className="w-full" />
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.18, rotate: -8 }}
                transition={{ type: 'spring', stiffness: 400, damping: 16 }}
                className="hidden md:block absolute top-8 right-9 lg:right-20 w-16 lg:w-18 rotate-12 z-10"
              >
                <CakeCrushSticker variant="croissant" className="w-full" />
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.16, rotate: 14 }}
                transition={{ type: 'spring', stiffness: 400, damping: 16 }}
                className="hidden md:block absolute bottom-7 right-8 lg:right-12 w-18 lg:w-20 -rotate-10 z-10"
              >
                <CakeCrushSticker variant="lime-seal" className="w-full" />
              </motion.div>

              {/* Main Centered Copy & Social CTA */}
              <div className="relative z-20 max-w-lg mx-auto text-center space-y-5">
                <div className="flex justify-center">
                  <CakeCrushSticker variant="scallop-logo" className="w-14 h-14 -rotate-6" />
                </div>

                {/* Highlighter-strip Eyebrow (rectangular editorial highlight, not pill) */}
                <div>
                  <span className="inline-block bg-brand-pink-soft px-3.5 py-1 text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.2em] text-brand-blue">
                    {socialSettings.clubEyebrow}
                  </span>
                </div>

                <h2 className="font-display text-3xl sm:text-5xl lg:text-[3.35rem] font-extrabold text-brand-blue tracking-[-0.03em] leading-[1.04] text-balance">
                  {socialSettings.clubHeadline}
                </h2>

                <p className="text-sm sm:text-base text-text-body/90 leading-relaxed max-w-md mx-auto">
                  {socialSettings.clubDescription}
                </p>

                {/* Primary Social CTA — Facebook link configured in Admin */}
                <div className="pt-2 flex flex-col items-center gap-3">
                  <motion.a
                    href={facebookHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    whileHover={{ y: -2, scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.18, ease: EDITORIAL_EASE }}
                    className="group inline-flex items-center gap-2.5 px-8 py-4 rounded-full bg-brand-blue text-white text-sm sm:text-base font-bold hover:bg-brand-pink transition-colors shadow-[0_12px_26px_rgba(0,15,127,0.22)] whitespace-nowrap shrink-0"
                  >
                    <FacebookGlyph className="w-4 h-4 sm:w-5 sm:h-5 text-brand-lime group-hover:text-white transition-colors shrink-0" />
                    <span>{socialSettings.clubCtaLabel}</span>
                    <ArrowUpRight className="w-4 h-4 sm:w-5 sm:h-5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
                  </motion.a>

                  <p className="text-xs font-medium text-text-muted">
                    Facebook chính thức <span aria-hidden="true">·</span>{' '}
                    <span className="font-semibold text-brand-blue">
                      {socialSettings.facebookHandle}
                    </span>
                  </p>
                </div>

                {/* Compact Mobile Polaroid Duo (< lg) */}
                <div className="grid grid-cols-2 gap-3.5 pt-4 max-w-xs mx-auto lg:hidden">
                  <div className="bg-white p-1.5 pb-2.5 border border-brand-blue/12 shadow-sm -rotate-2">
                    <div className="aspect-square overflow-hidden bg-brand-cream">
                      <img
                        src="/assets/aistudio/image_b64d555b.png"
                        alt="Hộp bánh phiên bản Crush Club"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                  <div className="bg-white p-1.5 pb-2.5 border border-brand-blue/12 shadow-sm rotate-2">
                    <div className="aspect-square overflow-hidden bg-brand-cream">
                      <img
                        src="/assets/aistudio/image_d2b4ca1b.png"
                        alt="Bánh hộp thiếc trái cây tươi Cake Crush"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </EditorialReveal>
      </div>

      {/* Crisp Architectural Block Ribbon seamlessly meeting the Piggy Pink Footer */}
      <BlockRibbonDivider colorA="#000F7F" colorB="#F0547A" colorC="#FFE6EC" />
    </section>
  );
}
