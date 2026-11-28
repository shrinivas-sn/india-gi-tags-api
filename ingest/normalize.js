const GOODS_MAP = new Map([
  ['agricultural', 'Agricultural'],
  ['agriculture', 'Agricultural'],
  ['food stuff', 'Food Stuff'],
  ['handicraft', 'Handicraft'],
  ['handicrafts', 'Handicraft'],
  ['manufactured', 'Manufactured'],
  ['natural', 'Natural Goods'],
  ['natural goods', 'Natural Goods'],
]);

const STATE_ALIASES = new Map([
  ['andaman and nicobar islands', 'Andaman and Nicobar Islands'],
  ['andhra pradesh', 'Andhra Pradesh'],
  ['arunachal pradesh', 'Arunachal Pradesh'],
  ['assam', 'Assam'],
  ['bihar', 'Bihar'],
  ['chhattisgarh', 'Chhattisgarh'],
  ['dadara & nagar haveli, daman diu', 'Dadra and Nagar Haveli and Daman and Diu'],
  ['dadra & nagar haveli and daman & diu', 'Dadra and Nagar Haveli and Daman and Diu'],
  ['dadra and nagar haveli and daman and diu', 'Dadra and Nagar Haveli and Daman and Diu'],
  ['delhi', 'Delhi'],
  ['goa', 'Goa'],
  ['gujarat', 'Gujarat'],
  ['haryana', 'Haryana'],
  ['himachal pradesh', 'Himachal Pradesh'],
  ['jammu & kashmir', 'Jammu and Kashmir'],
  ['jammu and kashmir', 'Jammu and Kashmir'],
  ['jharkhand', 'Jharkhand'],
  ['karnataka', 'Karnataka'],
  ['kerala', 'Kerala'],
  ['ladakh', 'Ladakh'],
  ['ladakh (ut)', 'Ladakh'],
  ['madhya pradesh', 'Madhya Pradesh'],
  ['maharashtra', 'Maharashtra'],
  ['manipur', 'Manipur'],
  ['meghalaya', 'Meghalaya'],
  ['mizoram', 'Mizoram'],
  ['nagaland', 'Nagaland'],
  ['odisha', 'Odisha'],
  ['pondicherry', 'Puducherry'],
  ['puducherry', 'Puducherry'],
  ['punjab', 'Punjab'],
  ['rajasthan', 'Rajasthan'],
  ['sikkim', 'Sikkim'],
  ['tamil nadu', 'Tamil Nadu'],
  ['tamilnadu', 'Tamil Nadu'],
  ['telangana', 'Telangana'],
  ['tripura', 'Tripura'],
  ['uttar pradesh', 'Uttar Pradesh'],
  ['uttar predesh', 'Uttar Pradesh'],
  ['uttarakhand', 'Uttarakhand'],
  ['uttarkhand', 'Uttarakhand'],
  ['west bengal', 'West Bengal'],
]);

// Compound names containing "&", ",", or "and" must be protected before splitting multi-state lists.
const PROTECTED_PATTERNS = [
  [/Dadara\s*&\s*Nagar\s*Haveli,\s*Daman\s*Diu/gi, 'Dadra and Nagar Haveli and Daman and Diu'],
  [/Andaman\s+and\s+Nicobar\s+Islands/gi, 'Andaman_and_Nicobar_Islands'],
  [/Jammu\s*(?:&|and)\s*Kashmir/gi, 'Jammu_and_Kashmir'],
];

/** Normalizes raw IP India goods labels into the five canonical GI classes. */
export function normalizeGoods(raw) {
  const key = String(raw || '').trim().replace(/\s+/g, ' ').toLowerCase();
  const mapped = GOODS_MAP.get(key);
  if (!mapped) {
    throw new Error(`Unknown GI goods category: "${raw}"`);
  }
  return mapped;
}

function canonicalStateName(token) {
  const restored = token.replace(/_/g, ' ').trim().replace(/\s+/g, ' ');
  const key = restored.toLowerCase();
  return STATE_ALIASES.get(key) ?? restored;
}

/** Splits and normalizes single-state or multi-state raw strings into canonical State/UT names. */
export function normalizeStates(raw) {
  let text = String(raw || '').trim().replace(/\s+/g, ' ');
  if (!text) {
    throw new Error('State value cannot be empty');
  }

  const direct = STATE_ALIASES.get(text.toLowerCase());
  if (direct) return [direct];

  const multiMatch = text.match(/^India\s*\((.+?)\)?$/i);
  if (multiMatch) {
    text = multiMatch[1].trim();
  }

  for (const [pattern, replacement] of PROTECTED_PATTERNS) {
    text = text.replace(pattern, replacement);
  }
  text = text.replace(/Dadra and Nagar Haveli and Daman and Diu/gi, 'Dadra_and_Nagar_Haveli_and_Daman_and_Diu');

  const parts = text
    .split(/\s*(?:,|\/|&|\band\b)\s*/i)
    .map(canonicalStateName)
    .filter(Boolean);

  const unique = [...new Set(parts)];
  if (!unique.length) {
    throw new Error(`Unable to extract states from "${raw}"`);
  }
  return unique;
}

/** Parses one or more IP India filing date tokens (including 3-digit zero-padded month typo). */
export function parseFilingDates(raw) {
  const text = String(raw || '').trim();
  const matches = [...text.matchAll(/(\d{1,2})[.-](\d{2,3})[.-](\d{4})/g)];
  if (!matches.length) {
    throw new Error(`Invalid filing date: "${raw}"`);
  }

  const dates = matches.map(([, ddRaw, mmRaw, yyyy]) => {
    const day = Number.parseInt(ddRaw, 10);
    const month = Number.parseInt(mmRaw, 10);
    const year = Number.parseInt(yyyy, 10);
    if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1999 || year > 2100) {
      throw new Error(`Out-of-range filing date "${ddRaw}.${mmRaw}.${yyyy}" in "${raw}"`);
    }
    return `${yyyy}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  });

  return {
    filing_date: dates[0],
    filing_dates: dates,
  };
}
