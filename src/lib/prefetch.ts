export interface NetworkConnection {
  saveData?: boolean;
  effectiveType?: string;
}

export function shouldPrefetchForConnection(
  conn?: NetworkConnection | null,
): boolean {
  if (!conn) return true;
  if (conn.saveData) return false;
  return conn.effectiveType !== 'slow-2g' && conn.effectiveType !== '2g';
}

export function getNavigatorConnection(): NetworkConnection | undefined {
  if (typeof navigator === 'undefined') return undefined;
  return (navigator as Navigator & { connection?: NetworkConnection }).connection;
}

export function isInternalPrefetchableHref(
  href: string,
  currentPathname: string,
): boolean {
  if (
    href.startsWith('http') ||
    href.startsWith('mailto:') ||
    href.startsWith('tel:') ||
    href.startsWith('#')
  ) {
    return false;
  }
  const targetPath = href.split('?')[0].split('#')[0] || '/';
  return targetPath !== currentPathname;
}
