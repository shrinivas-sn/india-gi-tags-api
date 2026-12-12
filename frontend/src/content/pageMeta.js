export const PAGE_META = {
  '/': {
    title: 'GI Tags India List API — Registered GIs, Free',
    description:
      'Free, keyless API for the full list of GI tags in India: every registered Geographical Indication by state and goods type, from IP India.',
  },
  '/docs': {
    title: 'API reference | India GI Tags API',
    description:
      'Endpoints, query parameters, error codes, rate limits, and JSON examples for the free, keyless India GI Tags API.',
  },
  '/gi-tag-list': {
    title: 'GI Tag List of India — State Wise, All Registered GIs',
    description:
      'State-wise list of every registered GI tag in India from the IP India register, with goods class and registration details. Free.',
  },
  '/playground': {
    title: 'Playground | India GI Tags API',
    description:
      'Test live /v1/gi, /v1/states, and /v1/categories endpoints and copy ready-to-run cURL and JavaScript snippets.',
  },
  '/guides': {
    title: 'Guides | India GI Tags API',
    description:
      'Technical guides on Indian GI distribution by state and goods class, multi-state GIs, and IP India PDF parsing.',
  },
  '/status': {
    title: 'Status and provenance | India GI Tags API',
    description:
      'Live API health, IP India source PDF SHA-256 checksum, Last-Modified date, and total registered GI tag counts.',
  },
  '/about': {
    title: 'About India GI Tags API — purpose, creator & contact',
    description:
      'Why the India GI Tags API exists, who built it, how the IP India GI PDF is parsed, and how to report issues.',
  },
};

export const NOT_FOUND_META = {
  title: 'Page not found | India GI Tags API',
  description:
    'The requested page does not exist. Explore the GI registry ledger, API playground, or technical documentation.',
};

export function resolvePageMeta(pathname, guides = []) {
  const match = /^\/guides\/(.+?)\/?$/.exec(pathname);
  if (match) {
    const guide = guides.find((g) => g.id === match[1]);
    return guide ? { title: guide.seoTitle || guide.title, description: guide.summary } : NOT_FOUND_META;
  }
  return PAGE_META[pathname] || NOT_FOUND_META;
}
