import CodeSnippet from '../components/CodeSnippet';
import JsonViewer from '../components/JsonViewer';
import { SOURCE_AUTHORITY, SOURCE_PDF_URL, SOURCE_POLICY_URL } from '../content/site';
import { useOrigin } from '../lib/site';

const SAMPLE_RESPONSE = {
  success: true,
  data: [
    {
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
    },
  ],
  meta: {
    count: 1,
    total_matched: 684,
    attribution: SOURCE_AUTHORITY,
  },
};

export default function DocsPage() {
  const origin = useOrigin();

  return (
    <div className="container">
      <h1>API Documentation</h1>
      <p className="hero-lead">
        All endpoints are read-only HTTP GET routes under <code>/v1</code>, require zero API keys, and send{' '}
        <code>Access-Control-Allow-Origin: *</code>.
      </p>

      <section className="panel">
        <h2>Endpoints</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Method & Path</th>
                <th>Parameters</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="mono">GET /health</td>
                <td>None</td>
                <td>Service status, dataset coverage, and endpoint inventory (alias of <code>GET /</code>).</td>
              </tr>
              <tr>
                <td className="mono">GET /v1/gi</td>
                <td className="mono">q, state, goods, status, filed_after, filed_before, limit, offset</td>
                <td>Filter and paginate registered Indian GI tags. Unknown state/goods return 404 with valid options.</td>
              </tr>
              <tr>
                <td className="mono">GET /v1/gi/:appNo</td>
                <td className="mono">by=app_no|sl</td>
                <td>Look up a GI record by IP India application number (including compound IDs) or serial number.</td>
              </tr>
              <tr>
                <td className="mono">GET /v1/states</td>
                <td>None</td>
                <td>List all 34 covered States and UTs with single-state, shared, and total GI counts.</td>
              </tr>
              <tr>
                <td className="mono">GET /v1/categories</td>
                <td>None</td>
                <td>List the 5 normalized goods classes with record counts and sample GI tags.</td>
              </tr>
              <tr>
                <td className="mono">GET /v1/meta</td>
                <td>None</td>
                <td>Upstream PDF URL, SHA-256 hash, Last-Modified date, fetch timestamp, and counts.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="two-col" style={{ marginBottom: '1.5rem' }}>
        <CodeSnippet
          label="Filter by state and goods (cURL)"
          code={`curl "${origin}/v1/gi?state=Maharashtra&goods=Handicraft&limit=20"`}
        />
        <CodeSnippet
          label="Lookup compound application number (JS)"
          code={`const res = await fetch("${origin}/v1/gi/115");\nconst json = await res.json();`}
        />
      </section>

      <section className="panel">
        <h2>Response Envelope & Rate Limit</h2>
        <p>
          Rate limiting is enforced at <strong>100 requests per 15 minutes per IP address</strong> on each server
          instance (returning HTTP <code>429</code> with code <code>RATE_LIMITED</code>). Invalid query parameters
          return HTTP <code>400 INVALID_PARAM</code>; unknown filter enum values return HTTP <code>404</code> with the
          list of valid values.
        </p>
        <JsonViewer data={SAMPLE_RESPONSE} label="Sample GI API response" />
      </section>

      <section className="panel">
        <h2>Source Attribution & Reuse</h2>
        <p>
          Data is ingested verbatim from{' '}
          <a href={SOURCE_PDF_URL} target="_blank" rel="noreferrer">
            IP India’s State-wise Registered GI PDF
          </a>{' '}
          and redistributed under the{' '}
          <a href={SOURCE_POLICY_URL} target="_blank" rel="noreferrer">
            IP India Copyright Policy
          </a>{' '}
          with attribution: <em>{SOURCE_AUTHORITY}</em>.
        </p>
      </section>
      <section className="panel">
        <h2>Machine-Readable Specifications</h2>
        <p>
          Download the <a href="/openapi.json">OpenAPI 3.1 specification</a> (<code>/openapi.json</code>) or the{' '}
          <a href="/llms.txt">LLMs index</a> (<code>/llms.txt</code>).
        </p>
      </section>
    </div>
  );
}
