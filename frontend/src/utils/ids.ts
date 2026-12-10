const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

function group(length: number, digitsOnly = false): string {
  const pool = digitsOnly ? '0123456789' : ALPHABET + '0123456789';
  let out = '';
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);
  for (let i = 0; i < length; i += 1) {
    out += pool[bytes[i] % pool.length];
  }
  return out;
}

/** FOL-ABCD-1234 */
export function generateNotebookPublicId(): string {
  return `FOL-${group(4)}-${group(4, true)}`.replace('-', '-');
}

/** Internal Firestore document id. Never used as an access token. */
export function createId(prefix = ''): string {
  const random = crypto.randomUUID().replace(/-/g, '').slice(0, 20);
  return `${prefix}${random}`;
}

export const NOTEBOOK_ID_PATTERN = /^FOLIO-[A-Z0-9][A-Z0-9-]{2,23}$/;
export const GENERATED_ID_PATTERN = /^FOL-(?!IO-)[A-Z0-9]{4}-[A-Z0-9]{4}$/;

export function normalizeNotebookId(input: string): string {
  return input.trim().toUpperCase().replace(/\s+/g, '-');
}

export function isValidNotebookId(id: string): boolean {
  return NOTEBOOK_ID_PATTERN.test(id) || GENERATED_ID_PATTERN.test(id);
}

/** A short, human friendly colour from a uid, used for collaborator carets. */
const CARET_COLORS = ['#80664F', '#76816A', '#B7877A', '#4C566B', '#C9A166', '#6D545F', '#5B7A72'];

export function colorFromId(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) % 100000;
  return CARET_COLORS[hash % CARET_COLORS.length];
}
