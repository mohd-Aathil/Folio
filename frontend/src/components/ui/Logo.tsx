import { Link } from 'react-router-dom';

export function Logo({ to = '/', compact = false }: { to?: string; compact?: boolean }) {
  return (
    <Link to={to} className="group inline-flex items-baseline gap-2">
      <span className="font-hand text-[30px] leading-none text-brown">Folio</span>
      {!compact ? (
        <span className="hidden text-[10px] uppercase tracking-[0.22em] text-muted sm:inline">
          journals
        </span>
      ) : null}
    </Link>
  );
}
