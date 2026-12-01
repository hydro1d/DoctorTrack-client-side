import * as React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  isLoading?: boolean;
}

const variantClasses: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-gradient-to-b from-[#2E6FF2] to-[#1D58D8] text-white hover:from-[#2563EB] hover:to-[#1D4ED8] shadow-cta border border-transparent focus-visible:ring-brand/25',
  secondary:
    'bg-brand-soft text-brand-hover hover:bg-blue-100/80 border border-blue-200/60 focus-visible:ring-brand/20',
  outline:
    'bg-surface text-ink border border-border hover:bg-subtle hover:border-slate-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)] focus-visible:ring-border',
  ghost:
    'bg-transparent text-ink-body hover:bg-slate-100/80 hover:text-ink border border-transparent focus-visible:ring-border',
  danger:
    'bg-gradient-to-b from-[#F43F5E] to-[#E11D48] text-white hover:from-[#E11D48] hover:to-[#BE123C] shadow-sm border border-transparent focus-visible:ring-rose-500/25',
};

const sizeClasses: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
  md: 'h-9 px-4 text-sm rounded-lg gap-2',
  lg: 'h-10 px-5 text-sm rounded-lg gap-2',
  icon: 'h-9 w-9 rounded-lg',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      disabled,
      children,
      type = 'button',
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        className={cn(
          'inline-flex items-center justify-center font-medium transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 disabled:opacity-50 disabled:pointer-events-none select-none cursor-pointer',
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      >
        {isLoading && <Loader2 className="h-4 w-4 animate-spin shrink-0" />}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
