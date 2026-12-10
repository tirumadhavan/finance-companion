import React from 'react';

interface AtmosphericEditorialCardProps {
  quote: string;
  subtext?: string;
  imageSrc?: string;
  className?: string;
  heightClass?: string;
}

export const AtmosphericEditorialCard: React.FC<AtmosphericEditorialCardProps> = ({
  quote,
  subtext,
  imageSrc = '/assets/aistudio/download__2__8b04477f.jpg',
  className = '',
  heightClass = 'min-h-[220px]',
}) => {
  return (
    <div
      className={`relative overflow-hidden rounded-3xl border border-white/12 shadow-[0_16px_40px_rgba(0,0,0,0.6)] flex flex-col justify-end p-6 sm:p-7 select-none group ${heightClass} ${className}`}
      style={{
        background: '#0d1310',
      }}
    >
      {/* Background artwork with gentle zoom on hover */}
      <div
        className="absolute inset-0 bg-cover bg-center transition-transform duration-700 ease-out group-hover:scale-105"
        style={{
          backgroundImage: `url(${imageSrc})`,
          opacity: 0.38,
          filter: 'contrast(115%) saturate(120%)',
        }}
      />

      {/* Cinematic dark emerald gradient overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(12,18,14,0.4) 0%, rgba(10,16,13,0.85) 65%, rgba(8,13,10,0.96) 100%)',
        }}
      />

      {/* Frosted specular top sheen */}
      <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />

      {/* Editorial Content */}
      <div className="relative z-10 space-y-3">
        <blockquote className="font-editorial text-xl sm:text-2xl font-bold leading-snug text-[#F5F5F0] tracking-tight whitespace-pre-line drop-shadow-md">
          {quote}
        </blockquote>

        {/* Glowing Emerald Horizon Line */}
        <div className="w-10 h-0.5 rounded-full bg-gradient-to-r from-[#42D392] to-[#256a4b] shadow-[0_0_8px_#42D392]" />

        {subtext && (
          <p className="text-xs text-[#8E9A92] font-medium tracking-wide drop-shadow">
            {subtext}
          </p>
        )}
      </div>
    </div>
  );
};
