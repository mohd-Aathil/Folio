export const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;

export function validateUsername(username: string): string | null {
  const value = username.trim().toLowerCase();
  if (!value) return 'Choose a username.';
  if (value.length < 3) return 'Use at least 3 characters.';
  if (value.length > 20) return 'Use 20 characters or fewer.';
  if (!USERNAME_PATTERN.test(value)) return 'Use lowercase letters, numbers and underscores only.';
  return null;
}

export function validateDisplayName(name: string): string | null {
  const value = name.trim();
  if (value.length < 2) return 'Add a display name.';
  if (value.length > 60) return 'Use 60 characters or fewer.';
  return null;
}

export function validateTitle(title: string): string | null {
  const value = title.trim();
  if (!value) return 'Add a title.';
  if (value.length > 80) return 'Use 80 characters or fewer.';
  return null;
}

export function validatePassword(password: string): string | null {
  if (password.length < 8) return 'Use at least 8 characters.';
  if (password.length > 200) return 'Use 200 characters or fewer.';
  return null;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-_]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 40);
}
