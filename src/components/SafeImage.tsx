import React, { useEffect, useRef, useState } from 'react';
import { Cake } from 'lucide-react';
import { BakeryLoader } from './BakeryLoader';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  containerClassName?: string;
  aspectClassName?: string;
  onClick?: () => void;
}

export function SafeImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  containerClassName = '',
  aspectClassName = 'aspect-[4/3]',
  onClick,
}: SafeImageProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(false);
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  if (!src || failed) {
    return (
      <div
        onClick={onClick}
        className={`relative overflow-hidden bg-brand-pink-soft/50 flex flex-col items-center justify-center text-brand-blue/50 select-none ${aspectClassName} ${containerClassName}`}
        role="img"
        aria-label={alt}
      >
        <Cake className="w-8 h-8 mb-2 stroke-[1.5]" />
        <span className="text-xs font-medium text-text-muted px-4 text-center line-clamp-2">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <div
      onClick={onClick}
      className={`relative overflow-hidden bg-brand-pink-soft/35 ${aspectClassName} ${containerClassName}`}
    >
      {!loaded && (
        <div
          className="absolute inset-0 flex items-center justify-center bg-brand-pink-soft/45"
          aria-hidden="true"
        >
          <BakeryLoader variant="cake-slices" size="sm" />
        </div>
      )}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        decoding="async"
        loading="lazy"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={`${className} transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
}
