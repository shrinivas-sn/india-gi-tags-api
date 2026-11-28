import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { GUIDES } from '../content/guidesData';
import { resolvePageMeta } from '../content/pageMeta';

export function usePageMeta() {
  const { pathname } = useLocation();
  useEffect(() => {
    const meta = resolvePageMeta(pathname, GUIDES);
    document.title = meta.title;
    const desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', meta.description);
  }, [pathname]);
}
