export function safeReturnUrl(value: string | null): string {
  const ok =
    !!value &&
    value.startsWith('/') &&
    !value.startsWith('//') &&
    !value.includes('\\');
  return ok ? value : '/';
}