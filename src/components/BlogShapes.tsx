import React from 'react';

/** Drips as [width, length] in px, left to right, with a 40px gap between them. */
const DRIPS: Array<[number, number]> = [
  [64, 70], [48, 34], [72, 104], [56, 50], [80, 82], [44, 30], [68, 116], [60, 58], [84, 90], [48, 40],
  [72, 108], [56, 46], [64, 76], [44, 32],
];
const GAP = 40;
const TOP = 26;

function icingPath() {
  let d = 'M0 0V26';
  for (const [w, length] of DRIPS) {
    const r = w / 2;
    d += `V${length - r + TOP}a${r} ${r} 0 0 0 ${w} 0V${TOP + GAP / 2}a${GAP / 2} ${GAP / 2} 0 0 1 ${GAP} 0`;
  }
  return `${d}V0Z`;
}
const WIDTH = DRIPS.reduce((sum, [w]) => sum + w + GAP, 0);
const PATH = icingPath();

/** Icing that runs down over whatever sits below. Keeps its shape at every width by cropping. */
export function Icing({ className = '', align = 'Mid' }: { className?: string; align?: 'Min' | 'Mid' | 'Max' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${WIDTH} 146`}
      preserveAspectRatio={`x${align}YMin slice`}
      className={`blog-icing absolute left-0 top-full -mt-px w-full overflow-visible pointer-events-none ${className}`}
    >
      <path d={PATH} fill="currentColor" />
    </svg>
  );
}
