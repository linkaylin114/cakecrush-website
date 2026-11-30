import React, { useEffect, useState } from 'react';
import { motion, useMotionValue } from 'motion/react';

const BUTTON_SELECTOR = 'button:not(:disabled), a[href], [role="button"]';

const TEXT_INPUT_SELECTOR = [
  'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="button"]):not([type="submit"]):not([type="reset"])',
  'textarea',
  '[contenteditable="true"]',
].join(', ');

/**
 * Custom Cake Crush cake-slice cursor for fine-pointer desktop devices.
 * Oriented with the pointed cake tip aimed up-left like a classic mouse pointer
 * for crisp click accuracy, with clean subtle scale feedback on buttons.
 */
export function CakeSliceCursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [isButton, setIsButton] = useState(false);
  const [isTextField, setIsTextField] = useState(false);
  const [isPressed, setIsPressed] = useState(false);

  const rawX = useMotionValue(-120);
  const rawY = useMotionValue(-120);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;

    const mediaQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    const syncEnabled = () => setEnabled(mediaQuery.matches);
    syncEnabled();

    mediaQuery.addEventListener('change', syncEnabled);
    return () => mediaQuery.removeEventListener('change', syncEnabled);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (!enabled) {
      root.classList.remove('has-cake-cursor');
      return;
    }

    root.classList.add('has-cake-cursor');

    const updateTargetState = (target: EventTarget | null) => {
      if (!(target instanceof Element)) {
        setIsButton(false);
        setIsTextField(false);
        return;
      }

      if (target.closest(TEXT_INPUT_SELECTOR)) {
        setIsTextField(true);
        setIsButton(false);
        return;
      }

      setIsTextField(false);
      setIsButton(target.closest(BUTTON_SELECTOR) !== null);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      rawX.set(e.clientX);
      rawY.set(e.clientY);
      setVisible(true);
      updateTargetState(e.target);
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      setIsPressed(true);
      updateTargetState(e.target);
    };

    const handlePointerUp = () => {
      setIsPressed(false);
    };

    const handleMouseLeave = () => {
      setVisible(false);
      setIsPressed(false);
    };

    const handleMouseEnter = () => {
      setVisible(true);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    document.documentElement.addEventListener('mouseleave', handleMouseLeave);
    document.documentElement.addEventListener('mouseenter', handleMouseEnter);

    return () => {
      root.classList.remove('has-cake-cursor');
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      document.documentElement.removeEventListener('mouseleave', handleMouseLeave);
      document.documentElement.removeEventListener('mouseenter', handleMouseEnter);
    };
  }, [enabled, rawX, rawY]);

  if (!enabled) return null;

  const showCake = visible && !isTextField;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden select-none"
    >
      {/* Up-left pointing cake slice — sharp wedge tip sits right at (0,0) hotspot */}
      <motion.div
        style={{ x: rawX, y: rawY }}
        animate={{ opacity: showCake ? 1 : 0 }}
        transition={{ duration: 0.1 }}
        className="fixed top-0 left-0 will-change-transform"
      >
        <motion.div
          animate={{
            scale: isPressed ? 0.9 : isButton ? 1.1 : 1,
          }}
          transition={{ type: 'spring', stiffness: 520, damping: 24 }}
          className="relative -ml-[6px] -mt-[2px] origin-[6px_2px]"
        >
          {/* Cake slice angled cleanly so the pointed tip aims up-left like a pointer arrow */}
          <svg
            viewBox="-4 0 38 38"
            fill="none"
            className="w-9 h-9 overflow-visible drop-shadow-[0_2px_4px_rgba(0,15,127,0.22)]"
          >
            {/* Rotate slice +38° around its pointed tip so tip sits at (2, 2) pointing up-left */}
            <g transform="translate(2, 2) rotate(38)">
              {/* Top pink glaze wedge — sharp pointer tip at (0, 0) */}
              <path
                d="M0 0 L22 -4.5 C24 -3 25 -0.5 25.5 2.5 L0 0 Z"
                fill="#FF8DA8"
                stroke="#000F7F"
                strokeWidth="1.75"
                strokeLinejoin="round"
              />
              {/* Cream sponge side face */}
              <path
                d="M0 0 L25.5 2.5 L24 12.2 C23.8 13.4 22.8 14.2 21.6 14.1 L2 10.6 C0.9 10.4 0.1 9.4 0.1 8.3 L0 0 Z"
                fill="#FDEBD2"
                stroke="#000F7F"
                strokeWidth="1.75"
                strokeLinejoin="round"
              />
              {/* White whipped cream center layer */}
              <path
                d="M0.9 3.6 L24.8 6.1 L24.5 8.2 L0.9 5.8 Z"
                fill="#FFFFFF"
              />
              {/* Pink strawberry cream filling layer */}
              <path
                d="M0.9 5.8 L24.5 8.2 L24.2 10.4 L1 8.1 Z"
                fill="#F0547A"
                fillOpacity="0.86"
              />
              {/* Fluffy cream dollop near back crust */}
              <path
                d="M17.2 -3.4 C17.6 -5.5 20.6 -5.7 21.5 -3.9 C23.2 -4.1 24.4 -2.8 23.9 -1.2 L17.1 -1.8 Z"
                fill="#FFFFFF"
                stroke="#000F7F"
                strokeWidth="1.45"
                strokeLinejoin="round"
              />
              {/* Glossy strawberry / cherry on top */}
              <circle
                cx="14.5"
                cy="-3.6"
                r="3.2"
                fill="#F0547A"
                stroke="#000F7F"
                strokeWidth="1.6"
              />
              <circle cx="13.5" cy="-4.5" r="0.95" fill="#FFFFFF" />
              {/* Cute stem */}
              <path
                d="M14.8 -6.8 C15.2 -9 17.1 -9.8 18.8 -9.4"
                stroke="#000F7F"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </g>
          </svg>
        </motion.div>
      </motion.div>
    </div>
  );
}
