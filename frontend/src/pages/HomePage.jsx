import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import CustomSelect from '../components/CustomSelect';
import snapshot from '../generated/snapshot.json';
import { apiGet } from '../lib/api';

function goodsPillClass(goods) {
  const lower = String(goods || '').toLowerCase();
  if (lower.includes('handicraft')) return 'goods-pill handicraft';
  if (lower.includes('agricultural')) return 'goods-pill agricultural';
  if (lower.includes('food')) return 'goods-pill food';
  return 'goods-pill';
}

export default function HomePage() {
  const [query, setQuery] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [goodsFilter, setGoodsFilter] = useState('');
  const [rows, setRows] = useState(snapshot.featured_tags);
  const [totalMatched, setTotalMatched] = useState(snapshot.meta.count);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (stateFilter) params.set('state', stateFilter);
    if (goodsFilter) params.set('goods', goodsFilter);
    params.set('limit', '25');

    setLoading(true);
    setError('');
    apiGet(`/v1/gi?${params.toString()}`, { signal: controller.signal })
      .then((res) => {
        setRows(res.data);
        setTotalMatched(res.meta.total_matched ?? res.data.length);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err.message);
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [query, stateFilter, goodsFilter]);

  return (
    <div className="container">
      <section className="hero-ledger">
        <h1>India GI Tags List API (IP India register)</h1>
        <p className="hero-lead">
          Free, keyless REST API serving {snapshot.meta.count.toLocaleString('en-IN')} officially registered Indian
          Geographical Indications across {snapshot.meta.state_count} States and Union Territories, parsed from IP
          India’s register.
        </p>
        <div className="hero-actions">
          <Link className="btn btn-primary" to="/gi-tag-list">
            GI tag list of India, state wise
          </Link>
          <Link className="btn btn-secondary" to="/playground">
            Open API Playground
          </Link>
          <Link className="btn btn-secondary" to="/docs">
            Read API Docs
          </Link>
        </div>

        <div className="metrics-strip">
          <div className="metric-box">
            <div className="metric-value">{snapshot.meta.count.toLocaleString('en-IN')}</div>
            <div className="metric-label">Registered GI tags</div>
          </div>
          <div className="metric-box accent">
            <div className="metric-value">{snapshot.meta.state_count}</div>
            <div className="metric-label">States and UTs</div>
          </div>
          <div className="metric-box">
            <div className="metric-value">{snapshot.meta.goods_counts.Handicraft}</div>
            <div className="metric-label">Handicraft GIs</div>
          </div>
          <div className="metric-box">
            <div className="metric-value">{snapshot.meta.goods_counts.Agricultural}</div>
            <div className="metric-label">Agricultural GIs</div>
          </div>
        </div>
      </section>

      <section className="panel" aria-labelledby="ledger-heading">
        <h2 id="ledger-heading">Search the Official GI Ledger</h2>
        <div className="filter-bar">
          <div className="field">
            <label htmlFor="gi-search">Search product or application number</label>
            <input
              id="gi-search"
              className="input"
              type="search"
              placeholder="Darjeeling, Kolhapuri, 169..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <CustomSelect
            id="gi-state"
            label="State or UT"
            value={stateFilter}
            onChange={setStateFilter}
            options={snapshot.states.map((s) => ({ value: s.state, label: `${s.state} (${s.total_count})` }))}
            allLabel="All 34 States & UTs"
          />
          <CustomSelect
            id="gi-goods"
            label="Goods class"
            value={goodsFilter}
            onChange={setGoodsFilter}
            options={snapshot.categories.map((c) => ({ value: c.goods, label: `${c.goods} (${c.count})` }))}
            allLabel="All 5 Classes"
          />
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setQuery('');
              setStateFilter('');
              setGoodsFilter('');
            }}
          >
            Reset
          </button>
        </div>

        {error && (
          <div className="error-box" role="alert">
            {error}
          </div>
        )}

        <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
          {loading ? 'Loading matching GI records...' : `Showing ${rows.length} of ${totalMatched} matching GI records`}
        </p>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>App. No.</th>
                <th>Geographical Indication</th>
                <th>Goods Class</th>
                <th>Filing Date</th>
                <th>State / UT</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && !loading ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '1.75rem 1rem', color: 'var(--text-muted)' }}>
                    No registered GI tags matched your active filters.{' '}
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ marginLeft: '0.5rem', padding: '0.3rem 0.7rem', fontSize: '0.85rem' }}
                      onClick={() => {
                        setQuery('');
                        setStateFilter('');
                        setGoodsFilter('');
                      }}
                    >
                      Reset all filters
                    </button>
                  </td>
                </tr>
              ) : (
                rows.map((tag) => (
                  <tr key={tag.sl_no}>
                    <td className="mono">{tag.app_no}</td>
                    <td>
                      <strong>{tag.name}</strong>
                    </td>
                    <td>
                      <span className={goodsPillClass(tag.goods)}>{tag.goods}</span>
                    </td>
                    <td className="mono">{tag.filing_date}</td>
                    <td>{tag.states.join(', ')}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="two-col">
        <div className="panel">
          <h2>Top States by Registered GIs</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>State / UT</th>
                  <th>Total</th>
                  <th>Single</th>
                  <th>Shared</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.states.slice(0, 8).map((s) => (
                  <tr key={s.state}>
                    <td>{s.state}</td>
                    <td className="mono">{s.total_count}</td>
                    <td className="mono">{s.single_state_count}</td>
                    <td className="mono">{s.shared_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel">
          <h2>Goods Class Breakdown</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Goods Class</th>
                  <th>Count</th>
                  <th>Sample Registered GIs</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.categories.map((c) => (
                  <tr key={c.goods}>
                    <td>
                      <span className={goodsPillClass(c.goods)}>{c.goods}</span>
                    </td>
                    <td className="mono">{c.count}</td>
                    <td>{c.sample_tags.slice(0, 3).map((t) => t.name).join(', ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
