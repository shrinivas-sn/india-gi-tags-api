import test from 'node:test';
import assert from 'node:assert/strict';
import { parseGiRawText } from '../parser.js';
import { normalizeGoods, normalizeStates, parseFilingDates } from '../normalize.js';

test('normalizeGoods maps raw PDF variants to canonical categories', () => {
  assert.equal(normalizeGoods('Agricultural'), 'Agricultural');
  assert.equal(normalizeGoods('Agriculture'), 'Agricultural');
  assert.equal(normalizeGoods('Food stuff'), 'Food Stuff');
  assert.equal(normalizeGoods('Food Stuff'), 'Food Stuff');
  assert.equal(normalizeGoods('Natural'), 'Natural Goods');
  assert.equal(normalizeGoods('Handicraft'), 'Handicraft');
  assert.equal(normalizeGoods('Manufactured'), 'Manufactured');
});

test('normalizeStates handles typos, UTs, and multi-state regions', () => {
  assert.deepEqual(normalizeStates('Uttar Predesh'), ['Uttar Pradesh']);
  assert.deepEqual(normalizeStates('Pondicherry'), ['Puducherry']);
  assert.deepEqual(normalizeStates('Ladakh (UT)'), ['Ladakh']);
  assert.deepEqual(normalizeStates('Jammu & Kashmir'), ['Jammu and Kashmir']);
  assert.deepEqual(
    normalizeStates('India (Maharashtra, Gujarat, Dadara & Nagar Haveli, Daman Diu'),
    ['Maharashtra', 'Gujarat', 'Dadra and Nagar Haveli and Daman and Diu'],
  );
  assert.deepEqual(
    normalizeStates('India (Punjab / Haryana / Himachal Pradesh / Delhi / Uttarkhand / Uttar Pradesh / Jammu & Kashmir)'),
    ['Punjab', 'Haryana', 'Himachal Pradesh', 'Delhi', 'Uttarakhand', 'Uttar Pradesh', 'Jammu and Kashmir'],
  );
  assert.deepEqual(normalizeStates('India (Kerala, Karnataka & Tamilnadu)'), ['Kerala', 'Karnataka', 'Tamil Nadu']);
});

test('parseFilingDates handles dots, hyphens, 3-digit month typo, and compound dates', () => {
  assert.deepEqual(parseFilingDates('03.02.2023'), {
    filing_date: '2023-02-03',
    filing_dates: ['2023-02-03'],
  });
  assert.deepEqual(parseFilingDates('31-03-2023'), {
    filing_date: '2023-03-31',
    filing_dates: ['2023-03-31'],
  });
  assert.deepEqual(parseFilingDates('03.012.2024'), {
    filing_date: '2024-12-03',
    filing_dates: ['2024-12-03'],
  });
  assert.deepEqual(parseFilingDates('19.11.2007 22.11.2007'), {
    filing_date: '2007-11-19',
    filing_dates: ['2007-11-19', '2007-11-22'],
  });
  assert.deepEqual(parseFilingDates('05.01.2009 & 09.02.2009'), {
    filing_date: '2009-01-05',
    filing_dates: ['2009-01-05', '2009-02-09'],
  });
});

test('parseGiRawText parses single-line, multi-line, compound app_no, and natural goods rows', () => {
  const sample = [
    'Details of GI Applications Registered as on December 31, 2025',
    'Sl.No. App.No. Geographical Indications Status Date of Filing Goods State',
    '1 1055 Andaman Karen Musley Rice Registered 03.02.2023 Agricultural Andaman and Nicobar Islands',
    '2 1059',
    'Nguat–Kuk’–‘Khawtha’ Coconut of Andaman',
    '& Nicobar',
    'Registered 20.02.2023 Agricultural Andaman and Nicobar Islands',
    '3 115 & 118 Assam (Orthodox) Registered 19.11.2007 22.11.2007 Agricultural Assam',
    '4 1114 Ambaji White Marble Registered 27.07.2023 Natural Gujarat',
    '5 1388 Surat Cut Diamond Registered 03.012.2024 Manufactured Gujarat',
    '6 139, 379 & 497Alphonso Registered 22.09.2008 Agricultural Maharashtra',
  ].join('\n');

  const rows = parseGiRawText(sample);
  assert.equal(rows.length, 6);
  assert.deepEqual(rows[0], {
    sl_no: 1,
    app_no: '1055',
    app_numbers: ['1055'],
    name: 'Andaman Karen Musley Rice',
    status: 'Registered',
    filing_date: '2023-02-03',
    filing_dates: ['2023-02-03'],
    raw_filing_date: '03.02.2023',
    goods: 'Agricultural',
    raw_goods: 'Agricultural',
    states: ['Andaman and Nicobar Islands'],
    raw_state: 'Andaman and Nicobar Islands',
  });
  assert.equal(rows[1].name, 'Nguat–Kuk’–‘Khawtha’ Coconut of Andaman & Nicobar');
  assert.deepEqual(rows[2].app_numbers, ['115', '118']);
  assert.deepEqual(rows[2].filing_dates, ['2007-11-19', '2007-11-22']);
  assert.equal(rows[3].goods, 'Natural Goods');
  assert.equal(rows[3].raw_goods, 'Natural');
  assert.equal(rows[4].filing_date, '2024-12-03');
  assert.equal(rows[4].raw_filing_date, '03.012.2024');
  assert.deepEqual(rows[5].app_numbers, ['139', '379', '497']);
  assert.equal(rows[5].name, 'Alphonso');
});

test('parseGiRawText throws on non-contiguous serial numbers or unparseable rows', () => {
  const broken = [
    '1 1055 Valid Row Registered 03.02.2023 Agricultural Assam',
    '3 1056 Skipped Serial Registered 03.02.2023 Agricultural Assam',
  ].join('\n');
  assert.throws(() => parseGiRawText(broken), /continuity|serial/i);
});
