import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GiService } from '../../backend/src/gi-service.js';

const frontendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outPath = path.join(frontendDir, 'src', 'generated', 'snapshot.json');

const gi = new GiService();
const states = gi.listStates();
const categories = gi.listCategories();

const featuredNames = [
  'Darjeeling Tea',
  'Kolhapuri Chappal',
  'Kancheepuram Silk',
  'Tirupathi Laddu',
  'Banaras Brocades and Sarees',
  'Basmati',
  'Pochampalli Ikat',
  'Alphonso',
];

const featured = [];
const seenSl = new Set();
for (const needle of featuredNames) {
  const hit = gi.tags.find((t) => t.name.toLowerCase().includes(needle.toLowerCase()));
  if (hit && !seenSl.has(hit.sl_no)) {
    seenSl.add(hit.sl_no);
    featured.push(hit);
  }
}
for (const t of gi.tags) {
  if (featured.length >= 25) break;
  if (!seenSl.has(t.sl_no)) {
    seenSl.add(t.sl_no);
    featured.push(t);
  }
}

const snapshot = {
  meta: gi.meta,
  states,
  categories,
  featured_tags: featured,
};

await fs.mkdir(path.dirname(outPath), { recursive: true });
await fs.writeFile(outPath, JSON.stringify(snapshot, null, 2) + '\n');

const fullList = {
  meta: {
    attribution: gi.meta.attribution,
    source_last_modified: gi.meta.source_last_modified,
    count: gi.meta.count,
    state_count: gi.meta.state_count,
    goods_counts: gi.meta.goods_counts,
  },
  states,
  categories,
  tags: gi.tags.map((t) => ({
    sl_no: t.sl_no,
    app_no: t.app_no,
    name: t.name,
    goods: t.goods,
    states: t.states,
    filing_date: t.filing_date,
  })),
};

await fs.writeFile(
  path.join(frontendDir, 'src', 'generated', 'gi-tag-list.json'),
  JSON.stringify(fullList, null, 2) + '\n',
);
console.log(`[snapshot] Wrote ${featured.length} featured tags, ${states.length} states, ${categories.length} categories.`);
