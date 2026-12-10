import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../../components/ui/Logo';

export function AuthLayout({
  children,
  eyebrow,
  title,
  subtitle,
  footer,
}: {
  children: ReactNode;
  eyebrow: string;
  title: string;
  subtitle: string;
  footer?: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-ivory lg:flex-row">
      <aside className="relative hidden w-[42%] flex-col justify-between overflow-hidden bg-[#e8ddcc] p-12 lg:flex">
        <div className="pointer-events-none absolute inset-0 opacity-70">
          <div className="absolute -left-16 top-24 h-64 w-64 rounded-full bg-rose/25 blur-3xl" />
          <div className="absolute -right-10 bottom-10 h-72 w-72 rounded-full bg-sage/20 blur-3xl" />
        </div>
        <Logo to="/" />
        <div className="relative">
          <div className="mx-auto w-full max-w-[320px] rotate-[-1.4deg] rounded-sm paper paper-lined px-8 py-10 shadow-page">
            <p className="font-hand text-[27px] leading-[1.75] text-ink/90">
              “It is late afternoon. The lamp is on. I write a little, then I draw the shape of the day.”
            </p>
            <p className="mt-6 font-hand text-lg text-muted">— a page from someone’s journal</p>
          </div>
        </div>
        <p className="relative max-w-sm text-sm leading-relaxed text-muted">
          Private by default. Shared on purpose. Every page holds a piece of you.
        </p>
      </aside>

      <div className="flex flex-1 flex-col">
        <div className="flex h-16 items-center px-6 lg:hidden">
          <Logo to="/" />
        </div>
        <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-10">
          <div className="w-full max-w-[400px] animate-fade-rise">
            <p className="mb-2 text-[11px] uppercase tracking-[0.2em] text-rose">{eyebrow}</p>
            <h1 className="text-[32px] leading-tight text-charcoal">{title}</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">{subtitle}</p>
            <div className="mt-8">{children}</div>
            {footer ? <div className="mt-8 text-sm text-muted">{footer}</div> : null}
            <p className="mt-10 text-center text-xs text-muted/70">
              <Link to="/" className="hover:text-charcoal">
                Folio
              </Link>{' '}
              · a softer place to put your thoughts
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
