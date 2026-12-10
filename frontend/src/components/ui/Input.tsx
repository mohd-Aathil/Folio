import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

export function FieldLabel({
  htmlFor,
  children,
  hint,
}: {
  htmlFor?: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <div className="mb-1 flex items-baseline justify-between gap-3">
      <label htmlFor={htmlFor} className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
        {children}
      </label>
      {hint ? <span className="text-[11px] text-muted/80">{hint}</span> : null}
    </div>
  );
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn('folio-input h-10', className)} {...rest} />;
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn('folio-input min-h-[84px] resize-y leading-relaxed', className)} {...rest} />;
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn('folio-input h-10 cursor-pointer pr-8', className)} {...rest}>
      {children}
    </select>
  );
}
