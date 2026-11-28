import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import { ApiError, GiService } from './gi-service.js';

const NAME = 'India GI Tags API (IP India Registry)';
export const ATTRIBUTION_FALLBACK =
  'Office of the Controller General of Patents, Designs and Trade Marks, Government of India (ipindia.gov.in)';

const ENDPOINTS = [
  'GET /health',
  'GET /v1/gi[?q=&state=&goods=&status=&filed_after=&filed_before=&limit=&offset=]',
  'GET /v1/gi/:appNo[?by=app_no|sl]',
  'GET /v1/states',
  'GET /v1/categories',
  'GET /v1/meta',
];

const distDir = fileURLToPath(new URL('../../frontend/dist', import.meta.url));
const PAGES = ['/', '/docs', '/playground', '/status', '/guides'];

export function createApp(options = {}) {
  const app = express();
  const gi = options.giService ?? new GiService({ dataDir: options.dataDir });

  app.set('trust proxy', options.trustProxy ?? 1);
  app.disable('x-powered-by');
  app.use(cors({ origin: '*', methods: ['GET', 'HEAD', 'OPTIONS'], allowedHeaders: ['Content-Type', 'Accept'] }));

  if (options.rateLimit !== false) {
    app.use(
      rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: options.rateLimitMax ?? 100,
        standardHeaders: false,
        legacyHeaders: false,
        handler: (req, res) =>
          res.status(429).json({
            success: false,
            error: {
              code: 'RATE_LIMITED',
              message: 'Too many requests. The limit is 100 requests per 15 minutes per IP address on each server instance.',
            },
          }),
      }),
    );
  }

  const ok = (res, data, meta = {}) => {
    const { source_last_modified, fetched_at, attribution } = gi.meta;
    res.status(200).json({
      success: true,
      data,
      meta: {
        ...meta,
        attribution: attribution ?? ATTRIBUTION_FALLBACK,
        source_last_modified,
        latest_fetched_at: fetched_at,
      },
    });
  };

  const info = (req, res) =>
    ok(res, {
      name: NAME,
      description:
        "Free, keyless REST API for India's officially registered Geographical Indications (GIs) across 34 States/UTs and 5 goods classes, sourced from IP India.",
      coverage: gi.coverage(),
      endpoints: ENDPOINTS,
      rate_limit: '100 requests per 15 minutes per IP address, counted on each server instance',
      status: 'operational',
    });

  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir, { index: false }));
    const sendPage = (file) => (req, res, next) =>
      req.accepts(['json', 'html']) === 'html' ? res.sendFile(path.join(distDir, file)) : next();
    for (const page of PAGES) app.get(page, sendPage(page === '/' ? 'index.html' : `${page.slice(1)}/index.html`));
    app.get('/guides/:id', (req, res, next) =>
      req.accepts(['json', 'html']) === 'html' &&
      /^[a-z0-9-]+$/.test(req.params.id) &&
      fs.existsSync(path.join(distDir, 'guides', req.params.id, 'index.html'))
        ? res.sendFile(path.join(distDir, 'guides', req.params.id, 'index.html'))
        : next(),
    );
  }

  app.get('/', info);
  app.get('/health', info);

  const v1 = express.Router();

  v1.get('/gi', (req, res) => {
    const result = gi.queryTags(req.query);
    ok(res, result.items, {
      count: result.items.length,
      total_matched: result.total_matched,
      ...result.filters,
    });
  });

  v1.get('/gi/:appNo', (req, res) => {
    const record = gi.getByAppNo(req.params.appNo, req.query);
    ok(res, record, { count: 1 });
  });

  v1.get('/states', (req, res) => {
    const states = gi.listStates();
    ok(res, states, { count: states.length });
  });

  v1.get('/categories', (req, res) => {
    const categories = gi.listCategories();
    ok(res, categories, { count: categories.length });
  });

  v1.get('/meta', (req, res) => {
    ok(res, gi.provenance(), { count: gi.tags.length });
  });

  app.use('/v1', v1);

  app.use((req, res) => {
    if (
      req.accepts(['json', 'html']) === 'html' &&
      !req.path.startsWith('/v1/') &&
      fs.existsSync(path.join(distDir, '404.html'))
    ) {
      return res.status(404).sendFile(path.join(distDir, '404.html'));
    }
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: `Route '${req.method} ${req.path}' not found. See GET /health for the endpoint list.` },
    });
  });

  // Express 5 routes sync & async errors to a 4-argument handler.
  app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
    if (err instanceof ApiError) {
      return res.status(err.status).json({
        success: false,
        error: { code: err.code, message: err.message, ...err.extra },
      });
    }
    if (!options.quiet) console.error(err);
    return res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: 'An unexpected internal server error occurred.' },
    });
  });

  return { app, gi };
}
