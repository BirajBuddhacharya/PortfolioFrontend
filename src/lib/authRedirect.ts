export const ADMIN_ROOT = '/studio-7f3c9a';
export const ADMIN_LOGIN = '/studio-7f3c9a/login';

export function safeAdminNext(next: string | null | undefined): string {
  if (!next) return ADMIN_ROOT;
  if (!next.startsWith(ADMIN_ROOT)) return ADMIN_ROOT;
  if (next.startsWith('//') || next.includes('\\')) return ADMIN_ROOT;
  if (
    next === ADMIN_LOGIN ||
    next.startsWith(`${ADMIN_LOGIN}/`) ||
    next.startsWith(`${ADMIN_LOGIN}?`) ||
    next.startsWith(`${ADMIN_LOGIN}#`)
  ) {
    return ADMIN_ROOT;
  }
  const afterRoot = next[ADMIN_ROOT.length];
  if (afterRoot !== undefined && afterRoot !== '/' && afterRoot !== '?' && afterRoot !== '#') {
    return ADMIN_ROOT;
  }
  return next;
}

export function buildLoginRedirectUrl(pathname: string, search = ''): string {
  const target = `${pathname}${search}`;
  if (!target || target === ADMIN_ROOT || target === `${ADMIN_ROOT}/`) {
    return ADMIN_LOGIN;
  }
  const params = new URLSearchParams({ next: safeAdminNext(target) });
  return `${ADMIN_LOGIN}?${params.toString()}`;
}
