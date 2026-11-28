import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseGiRawText } from './parser.js';

export const SOURCE_PDF_URL =
  'https://ipindia.gov.in/frontend/pdf/gi/registered/State_wise_Registered_GI_of_India.pdf';
export const SOURCE_PAGE_URL =
  'https://ipindia.gov.in/geographical-indications-track-application-list-of-registered-geographical-indications-and-authorised-users-part-a-register-list-of-registered-gi-of-india';
export const ATTRIBUTION =
  'Office of the Controller General of Patents, Designs and Trade Marks, Government of India (ipindia.gov.in)';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_DATA_DIR = path.join(ROOT_DIR, 'data', 'gi');
const MIN_EXPECTED_ROWS = 600;

export function extractPdfText(pdfPath) {
  return execFileSync('pdftotext', ['-raw', '-enc', 'UTF-8', pdfPath, '-'], {
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  });
}

async function readExistingMeta(metaPath) {
  try {
    return JSON.parse(await fs.readFile(metaPath, 'utf8'));
  } catch {
    return null;
  }
}

export async function runIngest({
  pdfPath = null,
  dataDir = DEFAULT_DATA_DIR,
  force = false,
  allowSmall = false,
  fetchImpl = fetch,
  timeoutMs = 30_000,
} = {}) {
  await fs.mkdir(dataDir, { recursive: true });
  const tagsPath = path.join(dataDir, 'tags.json');
  const metaPath = path.join(dataDir, 'meta.json');
  const existingMeta = await readExistingMeta(metaPath);

  let pdfBuffer;
  let sourceLastModified = existingMeta?.source_last_modified ?? null;
  let sourceEtag = existingMeta?.source_etag ?? null;
  let cleanupPath = null;
  let targetPdfPath = pdfPath;

  if (pdfPath) {
    pdfBuffer = await fs.readFile(pdfPath);
  } else {
    const headers = {};
    if (!force && existingMeta?.source_etag) headers['If-None-Match'] = existingMeta.source_etag;
    if (!force && existingMeta?.source_last_modified) headers['If-Modified-Since'] = existingMeta.source_last_modified;

    const response = await fetchImpl(SOURCE_PDF_URL, {
      headers,
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (response.status === 304) {
      return { unchanged: true, reason: 'HTTP 304 Not Modified', meta: existingMeta };
    }
    if (!response.ok) {
      throw new Error(`Failed to fetch GI PDF (${response.status} ${response.statusText})`);
    }
    pdfBuffer = Buffer.from(await response.arrayBuffer());
    sourceLastModified = response.headers.get('last-modified') ?? null;
    sourceEtag = response.headers.get('etag') ?? null;

    const tmpFile = path.join(os.tmpdir(), `india-gi-${Date.now()}.pdf`);
    await fs.writeFile(tmpFile, pdfBuffer);
    targetPdfPath = tmpFile;
    cleanupPath = tmpFile;
  }

  try {
    const sha256 = crypto.createHash('sha256').update(pdfBuffer).digest('hex');
    if (!force && !pdfPath && existingMeta?.source_sha256 === sha256) {
      return { unchanged: true, reason: 'Identical PDF SHA-256', meta: existingMeta };
    }

    const rawText = extractPdfText(targetPdfPath);
    const records = parseGiRawText(rawText);
    if (!allowSmall && records.length < MIN_EXPECTED_ROWS) {
      throw new Error(`Refusing implausibly small dataset (${records.length} rows < ${MIN_EXPECTED_ROWS})`);
    }

    const filingDates = records.flatMap((r) => r.filing_dates).sort();
    const stateSet = new Set(records.flatMap((r) => r.states));
    const goodsCounts = {};
    for (const r of records) {
      goodsCounts[r.goods] = (goodsCounts[r.goods] || 0) + 1;
    }

    const meta = {
      source_name: 'IP India Geographical Indications Registry',
      source_url: SOURCE_PDF_URL,
      source_page_url: SOURCE_PAGE_URL,
      attribution: ATTRIBUTION,
      source_sha256: sha256,
      source_bytes: pdfBuffer.length,
      source_last_modified: sourceLastModified,
      source_etag: sourceEtag,
      fetched_at: new Date().toISOString(),
      count: records.length,
      state_count: stateSet.size,
      goods_counts: goodsCounts,
      earliest_filing_date: filingDates[0],
      latest_filing_date: filingDates[filingDates.length - 1],
    };

    await fs.writeFile(tagsPath, JSON.stringify(records, null, 2) + '\n');
    await fs.writeFile(metaPath, JSON.stringify(meta, null, 2) + '\n');
    return { unchanged: false, count: records.length, meta };
  } finally {
    if (cleanupPath) {
      await fs.rm(cleanupPath, { force: true });
    }
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  const pdfIdx = args.indexOf('--pdf');
  const pdfPath = pdfIdx >= 0 ? args[pdfIdx + 1] : null;
  const force = args.includes('--force');
  const result = await runIngest({ pdfPath, force });
  console.log(JSON.stringify(result, null, 2));
}
