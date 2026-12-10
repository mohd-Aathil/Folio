import { initials } from '../../utils/format';
import { cn } from '../../utils/cn';

interface AvatarProps {
  name: string;
  src?: string | null;
  size?: number;
  className?: string;
  ring?: boolean;
}

export function Avatar({ name, src, size = 32, className, ring = false }: AvatarProps) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-sand bg-beige text-charcoal',
        ring && 'ring-2 ring-cream',
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.max(10, size * 0.36) }}
      title={name}
    >
      {src ? (
        <img src={src} alt="" className="h-full w-full object-cover" loading="lazy" />
      ) : (
        <span className="font-medium tracking-wide text-muted">{initials(name)}</span>
      )}
    </span>
  );
}
