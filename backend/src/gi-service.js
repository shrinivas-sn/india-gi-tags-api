import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_DATA_DIR = fileURLToPath(new URL('../../data/gi', import.meta.url));
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export class ApiError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

function readSingleQuery(value, name) {
  if (value === undefined) return null;
  if (Array.isArray(value)) {
    throw new ApiError(400, 'INVALID_PARAM', `Query parameter '${name}' must not be repeated.`);
  }
  const trimmed = String(value).trim();
  return trimmed.length > 0 ? trimmed : null;
}

function parseIntParam(value, name, { min, max, fallback }) {
  const raw = readSingleQuery(value, name);
  if (raw === null) return fallback;
  if (!/^\d+$/.test(raw)) {
    throw new ApiError(400, 'INVALID_PARAM', `Query parameter '${name}' must be an integer between ${min} and ${max}.`);
  }
  const parsed = Number.parseInt(raw, 10);
  if (parsed < min || parsed > max) {
    throw new ApiError(400, 'INVALID_PARAM', `Query parameter '${name}' must be between ${min} and ${max}.`);
  }
  return parsed;
}

function parseDateParam(value, name) {
  const raw = readSingleQuery(value, name);
  if (raw === null) return null;
  if (!ISO_DATE_RE.test(raw)) {
    throw new ApiError(400, 'INVALID_PARAM', `Query parameter '${name}' must use YYYY-MM-DD format.`);
  }
  const [year, month, day] = raw.split('-').map((n) => Number.parseInt(n, 10));
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() + 1 !== month ||
    check.getUTCDate() !== day
  ) {
    throw new ApiError(400, 'INVALID_PARAM', `Query parameter '${name}' (${raw}) is not a valid calendar date.`);
  }
  return raw;
}

export class GiService {
  constructor({ dataDir = DEFAULT_DATA_DIR } = {}) {
    this.dataDir = dataDir;
    this.tags = JSON.parse(fs.readFileSync(path.join(dataDir, 'tags.json'), 'utf8'));
    this.meta = JSON.parse(fs.readFileSync(path.join(dataDir, 'meta.json'), 'utf8'));

    this.validGoods = [...new Set(this.tags.map((t) => t.goods))].sort();
    this.validStatuses = [...new Set(this.tags.map((t) => t.status))].sort();
    this.validStates = [...new Set(this.tags.flatMap((t) => t.states))].sort();

    this._goodsByLower = new Map(this.validGoods.map((g) => [g.toLowerCase(), g]));
    this._statusByLower = new Map(this.validStatuses.map((s) => [s.toLowerCase(), s]));
    this._stateByLower = new Map(this.validStates.map((s) => [s.toLowerCase(), s]));
  }

  coverage() {
    return {
      total_tags: this.tags.length,
      state_count: this.validStates.length,
      categories: this.validGoods,
      earliest_filing_date: this.meta.earliest_filing_date,
      latest_filing_date: this.meta.latest_filing_date,
    };
  }

  provenance() {
    return { ...this.meta };
  }

  queryTags(query = {}) {
    const q = readSingleQuery(query.q, 'q');
    const stateRaw = readSingleQuery(query.state, 'state');
    const goodsRaw = readSingleQuery(query.goods, 'goods');
    const statusRaw = readSingleQuery(query.status, 'status');
    const filedAfter = parseDateParam(query.filed_after, 'filed_after');
    const filedBefore = parseDateParam(query.filed_before, 'filed_before');
    const limit = parseIntParam(query.limit, 'limit', { min: 1, max: 100, fallback: 50 });
    const offset = parseIntParam(query.offset, 'offset', { min: 0, max: 10000, fallback: 0 });

    if (filedAfter && filedBefore && filedAfter > filedBefore) {
      throw new ApiError(400, 'INVALID_PARAM', `'filed_after' (${filedAfter}) must not be later than 'filed_before' (${filedBefore}).`);
    }

    let state = null;
    if (stateRaw !== null) {
      state = this._stateByLower.get(stateRaw.toLowerCase());
      if (!state) {
        throw new ApiError(404, 'UNKNOWN_STATE', `Unknown state '${stateRaw}'. Valid values: ${this.validStates.join(', ')}`);
      }
    }

    let goods = null;
    if (goodsRaw !== null) {
      goods = this._goodsByLower.get(goodsRaw.toLowerCase());
      if (!goods) {
        throw new ApiError(404, 'UNKNOWN_GOODS_CATEGORY', `Unknown goods category '${goodsRaw}'. Valid values: ${this.validGoods.join(', ')}`);
      }
    }

    let status = null;
    if (statusRaw !== null) {
      status = this._statusByLower.get(statusRaw.toLowerCase());
      if (!status) {
        throw new ApiError(404, 'UNKNOWN_STATUS', `Unknown status '${statusRaw}'. Valid values: ${this.validStatuses.join(', ')}`);
      }
    }

    const qLower = q ? q.toLowerCase() : null;
    const matched = this.tags.filter((tag) => {
      if (state && !tag.states.includes(state)) return false;
      if (goods && tag.goods !== goods) return false;
      if (status && tag.status !== status) return false;
      if (filedAfter && !tag.filing_dates.some((d) => d >= filedAfter)) return false;
      if (filedBefore && !tag.filing_dates.some((d) => d <= filedBefore)) return false;
      if (qLower) {
        const hay = `${tag.name} ${tag.app_no} ${tag.raw_state} ${tag.goods}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });

    return {
      items: matched.slice(offset, offset + limit),
      total_matched: matched.length,
      filters: {
        q: q ?? null,
        state: state ?? 'all',
        goods: goods ?? 'all',
        status: status ?? 'all',
        filed_after: filedAfter ?? null,
        filed_before: filedBefore ?? null,
        limit,
        offset,
      },
    };
  }

  getByAppNo(rawParam, query = {}) {
    const by = readSingleQuery(query.by, 'by') || 'app_no';
    if (by !== 'app_no' && by !== 'sl') {
      throw new ApiError(400, 'INVALID_PARAM', `Query parameter 'by' must be 'app_no' or 'sl'.`);
    }
    const target = String(rawParam || '').trim();
    if (!target) {
      throw new ApiError(400, 'MISSING_PARAM', 'Application number is required.');
    }

    let found;
    if (by === 'sl') {
      if (!/^\d+$/.test(target)) {
        throw new ApiError(400, 'INVALID_PARAM', `Serial number '${target}' must be a positive integer.`);
      }
      const sl = Number.parseInt(target, 10);
      found = this.tags.find((t) => t.sl_no === sl);
    } else {
      if (!/^\d+[A-Za-z]?$/.test(target)) {
        throw new ApiError(400, 'INVALID_PARAM', 'app_no must be numeric');
      }
      const norm = target.toLowerCase();
      found = this.tags.find(
        (t) => t.app_no.toLowerCase() === norm || t.app_numbers.some((num) => num.toLowerCase() === norm),
      );
    }

    if (!found) {
      throw new ApiError(404, 'NOT_FOUND', `No GI record found matching ${by} '${target}'.`);
    }
    return found;
  }

  listStates() {
    const byState = new Map();
    for (const s of this.validStates) {
      byState.set(s, {
        state: s,
        total_count: 0,
        single_state_count: 0,
        shared_count: 0,
        goods_breakdown: {},
      });
    }
    for (const tag of this.tags) {
      const isShared = tag.states.length > 1;
      for (const s of tag.states) {
        const entry = byState.get(s);
        entry.total_count += 1;
        if (isShared) entry.shared_count += 1;
        else entry.single_state_count += 1;
        entry.goods_breakdown[tag.goods] = (entry.goods_breakdown[tag.goods] || 0) + 1;
      }
    }
    return [...byState.values()].sort((a, b) => b.total_count - a.total_count || a.state.localeCompare(b.state));
  }

  listCategories() {
    const byGoods = new Map();
    for (const g of this.validGoods) {
      byGoods.set(g, { goods: g, count: 0, sample_tags: [] });
    }
    for (const tag of this.tags) {
      const entry = byGoods.get(tag.goods);
      entry.count += 1;
      if (entry.sample_tags.length < 5) {
        entry.sample_tags.push({ app_no: tag.app_no, name: tag.name, states: tag.states });
      }
    }
    return [...byGoods.values()].sort((a, b) => b.count - a.count);
  }
}
