import React from 'react';

interface GlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'amber';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}

export const GlassButton: React.FC<GlassButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  children,
  icon,
  className = '',
  disabled,
  ...props
}) => {
  const sizeStyles = {
    sm: 'text-xs py-1.5 px-3.5 gap-1.5',
    md: 'text-xs sm:text-sm py-2 px-4 gap-2',
    lg: 'text-sm py-2.5 px-5 gap-2.5',
  };

  const variantStyles = {
    primary: 'liquid-pill-primary',
    secondary: 'liquid-pill-secondary',
    amber: 'liquid-pill-amber',
    danger: 'liquid-pill-danger',
    ghost:
      'bg-transparent hover:bg-white/6 text-[#8E9A92] hover:text-[#F5F5F0] rounded-full active:scale-[0.98] transition-colors',
  };

  const disabledStyles = disabled
    ? 'opacity-40 cursor-not-allowed pointer-events-none'
    : 'cursor-pointer';

  return (
    <button
      className={`inline-flex items-center justify-center whitespace-nowrap shrink-0 select-none ${sizeStyles[size]} ${variantStyles[variant]} ${disabledStyles} ${className}`}
      disabled={disabled}
      {...props}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span className="truncate">{children}</span>
    </button>
  );
};
