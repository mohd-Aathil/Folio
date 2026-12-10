export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

export function classForRole(role: string): string {
  if (role === 'owner') return 'bg-brown/10 text-brown';
  if (role === 'editor') return 'bg-sage/15 text-sage';
  return 'bg-beige text-muted';
}
