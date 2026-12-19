import { useEffect, useState, useCallback } from 'react';
import type { RoutePath } from '../types/school';

const VALID_ROUTES = new Set<RoutePath>([
  '/',
  '/about',
  '/gallery',
  '/updates',
  '/admission',
  '/mandatory-disclosure',
  '/view-document',
  '/papers',
  '/curricular',
  '/ebook',
  '/digilocker',
  '/pariksha',
  '/cbse',
  '/contact',
  '/djps-bot',
  '/admin-login',
  '/dashboard',
]);

function parseHash(): { path: RoutePath; params: URLSearchParams } {
  const raw = window.location.hash.replace(/^#/, '');
  // Preserve compatibility with direct `?id=...` disclosure links
  if (!raw && window.location.search.includes('id=')) {
    return {
      path: '/view-document',
      params: new URLSearchParams(window.location.search),
    };
  }
  const [pathnamePart, queryPart] = (raw || '/').split('?');
  const normalized = (pathnamePart.startsWith('/') ? pathnamePart : `/${pathnamePart}`) as RoutePath;
  const path: RoutePath = VALID_ROUTES.has(normalized) ? normalized : '/';
  return {
    path,
    params: new URLSearchParams(queryPart || ''),
  };
}

export function useHashRoute() {
  const [state, setState] = useState(parseHash);

  useEffect(() => {
    const onHashChange = () => setState(parseHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((to: RoutePath, query?: Record<string, string>) => {
    const qs = query ? `?${new URLSearchParams(query).toString()}` : '';
    const nextHash = `#${to}${qs}`;
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      setState(parseHash());
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return {
    route: state.path,
    params: state.params,
    navigate,
  };
}
