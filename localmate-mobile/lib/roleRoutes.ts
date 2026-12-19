/**
 * The (tourist) and (guide) route groups share some URLs. When the URL resolves to the group of the
 * other role (web reload / deep link), send the user to the same screen in their own group.
 */
const SHARED_PATHS = [/^\/$/, /^\/profile$/, /^\/chat\/[^/]+$/];

export type AppRole = 'TOURIST' | 'GUIDE';

export function hrefForRole(role: AppRole, pathname: string): string {
  const group = role === 'GUIDE' ? '/(guide)' : '/(tourist)';
  if (pathname !== '/' && SHARED_PATHS.some((re) => re.test(pathname))) return `${group}${pathname}`;
  return group;
}
