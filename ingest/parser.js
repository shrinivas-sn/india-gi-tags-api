import { normalizeGoods, normalizeStates, parseFilingDates } from './normalize.js';

const ROW_PATTERN = new RegExp(
  [
    '^(\\d+)\\s+',
    '(\\d+(?:\\s*(?:,|&)\\s*\\d+)*)\\s*',
    '([A-Za-z(].+?)\\s+',
    '(Registered|Renewed|Expired|Pending)\\s+',
    '((?:\\d{1,2}[.-]\\d{2,3}[.-]\\d{4})(?:\\s*(?:&|\\s)\\s*\\d{1,2}[.-]\\d{2,3}[.-]\\d{4})*)\\s+',
    '(Agricultural|Agriculture|Handicraft|Handicrafts|Manufactured|Food\\s*Stuff|Natural\\s*Goods?|Natural)\\s+',
    '(.+)$',
  ].join(''),
  'i',
);

const HEADER_PATTERNS = [
  /^Details of GI Applications/i,
  /^Sl\.No\.\s+App\.No\./i,
];

function isHeaderLine(line) {
  return HEADER_PATTERNS.some((re) => re.test(line));
}

function parseAppNumbers(rawAppNo) {
  const normalized = rawAppNo.replace(/\s*,\s*/g, ', ').replace(/\s*&\s*/g, ' & ').trim();
  const numbers = normalized.split(/\s*(?:,|&)\s*/).map((part) => part.trim()).filter(Boolean);
  return { app_no: normalized, app_numbers: numbers };
}

/** Parses `pdftotext -raw -enc UTF-8` output from IP India's State-wise Registered GI PDF. */
export function parseGiRawText(rawText) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !isHeaderLine(line));

  const grouped = [];
  for (const line of lines) {
    if (/^\d+\s+/.test(line)) {
      grouped.push([line]);
    } else if (grouped.length > 0) {
      grouped[grouped.length - 1].push(line);
    } else {
      throw new Error(`Unexpected orphan line before first serial row: "${line}"`);
    }
  }

  if (!grouped.length) {
    throw new Error('No GI records found in extracted PDF text');
  }

  const records = [];
  for (let i = 0; i < grouped.length; i += 1) {
    const joined = grouped[i].join(' ').replace(/\s+/g, ' ').trim();
    const match = joined.match(ROW_PATTERN);
    if (!match) {
      throw new Error(`Failed to parse GI record at row index ${i + 1}: "${joined}"`);
    }

    const slNo = Number.parseInt(match[1], 10);
    const expectedSlNo = i + 1;
    if (slNo !== expectedSlNo) {
      throw new Error(`Serial continuity error: expected ${expectedSlNo}, got ${slNo} ("${joined}")`);
    }

    const { app_no, app_numbers } = parseAppNumbers(match[2]);
    const name = match[3].trim();
    const status = match[4].trim();
    const rawFilingDate = match[5].trim();
    const { filing_date, filing_dates } = parseFilingDates(rawFilingDate);
    const rawGoods = match[6].trim();
    const goods = normalizeGoods(rawGoods);
    const rawState = match[7].trim();
    const states = normalizeStates(rawState);

    records.push({
      sl_no: slNo,
      app_no,
      app_numbers,
      name,
      status,
      filing_date,
      filing_dates,
      raw_filing_date: rawFilingDate,
      goods,
      raw_goods: rawGoods,
      states,
      raw_state: rawState,
    });
  }

  return records;
}
