import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const frontendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const snapshot = JSON.parse(fs.readFileSync(path.join(frontendDir, '..', 'data', 'gi', 'meta.json'), 'utf8'));
const publicDir = path.join(frontendDir, 'public');
const outPng = path.join(publicDir, 'og-image.png');
const tempHtml = path.join(publicDir, '.og-image-render.html');

const chromeCandidates = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
];

const browser = chromeCandidates.find((p) => fs.existsSync(p));
if (!browser) {
  throw new Error(`No headless Chrome/Edge binary found in: ${chromeCandidates.join(', ')}`);
}

const total = snapshot.count.toLocaleString('en-IN');
const stateCount = snapshot.state_count;
const goods = snapshot.goods_counts || {};

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      html, body {
        width: 1200px;
        height: 630px;
        overflow: hidden;
        background: #F7F3EB;
        color: #1F2421;
        font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
      }
      .frame {
        width: 1200px;
        height: 630px;
        padding: 54px 64px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        background:
          radial-gradient(circle at 92% 14%, rgba(180, 67, 44, 0.12), transparent 38%),
          linear-gradient(180deg, #FAF7F0 0%, #F4EFE4 100%);
        border: 2px solid #E2D9C8;
      }
      .top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 1px solid #DFD5C3;
        padding-bottom: 20px;
      }
      .brand {
        display: flex;
        align-items: center;
        gap: 14px;
        font-size: 22px;
        font-weight: 700;
        color: #172554;
        letter-spacing: -0.01em;
      }
      .seal {
        width: 34px;
        height: 34px;
        border-radius: 7px;
        background: #172554;
        border: 2px solid #B4432C;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        color: #FFFDF9;
        font-family: Consolas, monospace;
        font-size: 16px;
        font-weight: 700;
      }
      .badge {
        font-family: Consolas, monospace;
        font-size: 16px;
        font-weight: 600;
        color: #B4432C;
        border: 1.5px solid #B4432C;
        padding: 6px 14px;
        border-radius: 999px;
        background: #FFFDF9;
      }
      .main {
        display: grid;
        grid-template-columns: 1.15fr 0.85fr;
        gap: 44px;
        align-items: center;
      }
      h1 {
        font-family: Georgia, "Times New Roman", serif;
        font-size: 56px;
        line-height: 1.08;
        color: #172554;
        margin-bottom: 18px;
        letter-spacing: -0.02em;
      }
      p {
        font-size: 23px;
        line-height: 1.45;
        color: #44403C;
      }
      .ledger-card {
        background: #FFFDF9;
        border: 1.5px solid #D6CBB8;
        border-radius: 12px;
        padding: 26px 28px;
        box-shadow: 0 10px 28px rgba(23, 37, 84, 0.08);
      }
      .ledger-title {
        font-family: Consolas, monospace;
        font-size: 15px;
        color: #1D3557;
        margin-bottom: 16px;
        font-weight: 700;
      }
      .ledger-row {
        display: flex;
        justify-content: space-between;
        padding: 10px 0;
        border-top: 1px solid #ECE4D5;
        font-size: 18px;
      }
      .ledger-row strong {
        font-family: Consolas, monospace;
        color: #172554;
      }
      .footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-top: 1px solid #DFD5C3;
        padding-top: 18px;
        font-size: 17px;
        color: #57534E;
      }
      .mono {
        font-family: Consolas, monospace;
        color: #172554;
        font-weight: 600;
      }
    </style>
  </head>
  <body>
    <div class="frame">
      <div class="top">
        <div class="brand">
          <span class="seal">GI</span>
          <span>India GI Tags API</span>
        </div>
        <div class="badge">FREE • KEYLESS • REST JSON</div>
      </div>

      <div class="main">
        <div>
          <h1>Official IP India Geographical Indications Register</h1>
          <p>Search ${total} registered GI products across ${stateCount} States &amp; UTs by goods class, multi-state provenance, and filing date.</p>
        </div>

        <div class="ledger-card">
          <div class="ledger-title">GET /v1/gi?state=Maharashtra&amp;goods=Handicraft</div>
          <div class="ledger-row"><span>Registered GI Tags</span><strong>${total}</strong></div>
          <div class="ledger-row"><span>States &amp; UTs</span><strong>${stateCount}</strong></div>
          <div class="ledger-row"><span>Handicrafts</span><strong>${goods.Handicraft ?? 0}</strong></div>
          <div class="ledger-row"><span>Agricultural</span><strong>${goods.Agricultural ?? 0}</strong></div>
          <div class="ledger-row"><span>Food &amp; Natural</span><strong>${(goods['Food Stuff'] ?? 0) + (goods['Natural Goods'] ?? 0)}</strong></div>
        </div>
      </div>

      <div class="footer">
        <span>Source: Office of CGPDTM (ipindia.gov.in)</span>
        <span class="mono">/v1/gi • /v1/gi/:appNo • /v1/states • /v1/categories • /v1/meta</span>
      </div>
    </div>
  </body>
</html>`;

await fs.promises.mkdir(publicDir, { recursive: true });
await fs.promises.writeFile(tempHtml, html);

try {
  execFileSync(
    browser,
    [
      '--headless',
      '--disable-gpu',
      '--hide-scrollbars',
      '--window-size=1200,630',
      `--screenshot=${outPng}`,
      `file:///${tempHtml.replace(/\\/g, '/')}`,
    ],
    { stdio: 'pipe' },
  );
  const stat = await fs.promises.stat(outPng);
  console.log(`[og-image] Generated ${outPng} (${(stat.size / 1024).toFixed(1)} KB)`);
} finally {
  await fs.promises.rm(tempHtml, { force: true });
}
