import { useEffect, useState } from 'react';
import StatusBadge from '../components/StatusBadge';
import snapshot from '../generated/snapshot.json';
import { apiGet } from '../lib/api';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function formatDisplayDate(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value || '');
  return `${String(d.getUTCDate()).padStart(2, '0')} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export default function StatusPage() {
  const [meta, setMeta] = useState(snapshot.meta);
  const [healthStatus, setHealthStatus] = useState('checking');
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([apiGet('/health'), apiGet('/v1/meta')])
      .then(([, metaRes]) => {
        if (metaRes?.data) setMeta(metaRes.data);
        setHealthStatus('operational');
      })
      .catch((err) => {
        setHealthStatus('offline');
        setError(err.message);
      });
  }, []);

  return (
    <div className="container">
      <h1>Service Status & Source Provenance</h1>
      <p className="hero-lead">
        Live check of the <code>/health</code> and <code>/v1/meta</code> endpoints plus cryptographic provenance for the IP India PDF snapshot.
      </p>
          <p style={{ fontSize: '0.88rem', opacity: 0.78, margin: '4px 0 0' }}>{`Last updated: ${formatDisplayDate(meta.fetched_at)}`}</p>

      {error && (
        <div className="error-box" role="alert">
          Live API check failed ({error}); showing build-time snapshot provenance below.
        </div>
      )}

      <section className="panel">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
          <h2 style={{ margin: 0 }}>Provenance & Freshness</h2>
          <StatusBadge status={healthStatus} />
        </div>

        <div className="table-wrap">
          <table>
            <tbody>
              <tr>
                <th>Authority</th>
                <td>{meta.attribution}</td>
              </tr>
              <tr>
                <th>Source PDF</th>
                <td>
                  <a href={meta.source_url} target="_blank" rel="noreferrer">
                    {meta.source_url}
                  </a>
                </td>
              </tr>
              <tr>
                <th>Source Last-Modified</th>
                <td className="mono">{meta.source_last_modified || 'Unknown'}</td>
              </tr>
              <tr>
                <th>Latest Fetched At</th>
                <td className="mono">{meta.fetched_at}</td>
              </tr>
              <tr>
                <th>Source SHA-256</th>
                <td className="mono" style={{ wordBreak: 'break-all' }}>
                  {meta.source_sha256}
                </td>
              </tr>
              <tr>
                <th>Total Registered GIs</th>
                <td className="mono">{meta.count}</td>
              </tr>
              <tr>
                <th>States & UTs Covered</th>
                <td className="mono">{meta.state_count}</td>
              </tr>
              <tr>
                <th>Filing Date Range</th>
                <td className="mono">
                  {meta.earliest_filing_date} to {meta.latest_filing_date}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
