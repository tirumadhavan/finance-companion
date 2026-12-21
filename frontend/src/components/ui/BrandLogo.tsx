import React from 'react';

export function BrandLogo({ size = 32, className = '' }: { size?: number; className?: string }) {
  return <img
    src="/assets/finance-companion-logo.png"
    alt=""
    width={size}
    height={size}
    className={`shrink-0 rounded-[22%] object-contain ${className}`}
  />;
}
