export const GUIDES = [
  {
    id: 'state-and-goods-distribution',
    seoTitle: 'India GI Tags by State and Goods Class',
    title: 'How India’s 684 Registered GI Tags Break Down by State and Goods Class',
    summary:
      'Analyze IP India’s 684 registered Geographical Indications across 34 States and UTs, led by Handicrafts (375) and Agricultural products (225).',
    readTime: '4 min read',
    category: 'Registry Analysis',
    date: '2026-11-28',
    keywords: ['india gi tags', 'handicraft gi', 'agricultural gi', 'ipindia api'],
    sections: [
      {
        heading: 'Category Distribution in the Official Register',
        content:
          'Across the 684 numbered records in IP India’s State-wise Registered GI register (Last-Modified 14 November 2026), Handicrafts account for 375 entries (54.8%), followed by Agricultural goods with 225 entries (32.9%), Food Stuff with 54 entries (7.9%), Manufactured goods with 27 entries (3.9%), and Natural Goods with 3 entries (Ambaji White Marble, Makrana Marble, and Chunar Balua Patthar).',
      },
      {
        heading: 'Querying State and Category Totals via REST',
        content:
          'Use /v1/states to retrieve per-state totals split into single-state and shared multi-state GIs, or combine ?state= and ?goods= filters on /v1/gi for marketplace or ONDC catalog validation.',
        code: 'curl "https://india-gi-tags-api.vercel.app/v1/gi?state=Maharashtra&goods=Handicraft"',
      },
    ],
  },
  {
    id: 'multi-state-gi-normalization',
    seoTitle: 'Handling Multi-State Indian GI Registrations',
    title: 'Querying Shared Multi-State GIs Such as Basmati, Alphonso, and Kolhapuri Chappal',
    summary:
      'Learn how the API normalizes multi-state strings and PDF spelling quirks into a clean states array while keeping raw_state intact.',
    readTime: '4 min read',
    category: 'Data Normalization',
    date: '2026-11-28',
    keywords: ['multi-state gi', 'kolhapuri chappal gi', 'basmati gi', 'state normalization'],
    sections: [
      {
        heading: 'Why Raw State Strings Break Exact Filtering',
        content:
          'IP India’s PDF lists shared geographical indications in composite strings such as "India (Karnataka & Maharashtra)" for Kolhapuri Chappal (App. No. 169) and "India (Kerala, Karnataka & Tamilnadu)" for Malabar Pepper (App. No. 49 & 56), alongside minor typos like "Uttar Predesh" or unclosed parentheses.',
      },
      {
        heading: 'Normalized Array + Raw Provenance',
        content:
          'Every API item preserves raw_state verbatim and exposes a normalized states array. Filtering with ?state=Karnataka matches both Karnataka-only GIs and shared multi-state registrations automatically.',
        code: 'curl "https://india-gi-tags-api.vercel.app/v1/gi/169"',
      },
    ],
  },
  {
    id: 'ip-india-pdf-provenance',
    seoTitle: 'Parsing IP India GI Registry PDFs Cleanly',
    title: 'Extracting Deterministic JSON from IP India’s State-Wise Registered GI PDF',
    summary:
      'Why layout-based PDF text extraction scrambles state columns and how row-stream parsing with SHA-256 checks preserves 684 records intact.',
    readTime: '5 min read',
    category: 'Ingestion Pipeline',
    date: '2026-11-28',
    keywords: ['ip india pdf', 'pdftotext raw', 'gi registry provenance', 'open government data'],
    sections: [
      {
        heading: 'Layout Drift vs. Raw Logical Stream',
        content:
          'In IP India’s 12-page PDF, visual layout extraction places the State column at a different vertical coordinate than the GI product name, causing adjacent rows to bleed together. Extracting the PDF in raw logical stream order with UTF-8 encoding keeps every field aligned to its serial number.',
      },
      {
        heading: 'Verifying Source Integrity',
        content:
          'Every weekly ingestion run checks HTTP ETag and Last-Modified headers, computes the SHA-256 digest of the official PDF, enforces strict 1..N serial continuity, and publishes full provenance on /v1/meta.',
        code: 'curl "https://india-gi-tags-api.vercel.app/v1/meta"',
      },
    ],
  },
];
