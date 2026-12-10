import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../../utils/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'quiet';
type Size = 'sm' | 'md' | 'lg' | 'icon';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
  children?: ReactNode;
}

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-brown text-cream border border-brown/80 hover:bg-[#6f573f] active:bg-[#614b36] shadow-soft',
  secondary:
    'bg-cream text-charcoal border border-sand hover:bg-beige/70 active:bg-beige',
  ghost:
    'bg-transparent text-charcoal border border-transparent hover:bg-beige/60 active:bg-beige',
  quiet:
    'bg-transparent text-muted border border-transparent hover:text-charcoal hover:bg-beige/50',
  danger:
    'bg-[#A0403A] text-cream border border-[#8c352f] hover:bg-[#8c352f] shadow-soft',
};

const SIZES: Record<Size, string> = {
  sm: 'h-8 px-3 text-[13px] gap-1.5 rounded-[8px]',
  md: 'h-10 px-4 text-sm gap-2 rounded-folio',
  lg: 'h-12 px-6 text-[15px] gap-2 rounded-folio',
  icon: 'h-9 w-9 rounded-[8px] justify-center',
};

export function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  icon,
  className,
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex select-none items-center justify-center font-medium transition-colors duration-150 ease-paper disabled:cursor-not-allowed disabled:opacity-55',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...rest}
    >
      {loading ? (
        <span
          aria-hidden
          className="h-3.5 w-3.5 animate-spin rounded-full border-[1.5px] border-current border-t-transparent"
        />
      ) : (
        icon
      )}
      {children}
    </button>
  );
}
