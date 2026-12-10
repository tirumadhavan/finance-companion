import React from 'react';

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  variant?: 'default' | 'elevated' | 'subtle';
  interactive?: boolean;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  className = '',
  variant = 'default',
  interactive = false,
  ...props
}) => {
  const variantStyles = {
    default: 'frosted-glass rounded-3xl p-6 md:p-7',
    elevated: 'frosted-glass-elevated rounded-3xl p-7 md:p-8',
    subtle: 'frosted-glass-subtle rounded-2xl p-5 md:p-6',
  };

  const interactiveStyle = interactive
    ? 'transition-all duration-300 hover:border-white/20 hover:translate-y-[-2px] hover:shadow-[0_20px_48px_-10px_rgba(0,0,0,0.7)] cursor-pointer'
    : '';

  return (
    <div
      className={`${variantStyles[variant]} ${interactiveStyle} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
