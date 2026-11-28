import { useEffect, useMemo, useRef, useState } from 'react';
import CodeSnippet from '../components/CodeSnippet';
import CustomSelect from '../components/CustomSelect';
import JsonViewer from '../components/JsonViewer';
import snapshot from '../generated/snapshot.json';
import { apiGet } from '../lib/api';
import { useOrigin } from '../lib/site';

export default function PlaygroundPage() {
  const origin = useOrigin();
  const [endpoint, setEndpoint] = useState('/v1/gi');
  const [q, setQ] = useState('');
  const [stateFilter, setStateFilter] = useState('Tamil Nadu');
  const [goodsFilter, setGoodsFilter] = useState('');
  const [appNo, setAppNo] = useState('1055');
  const [limit, setLimit] = useState('10');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const controllerRef = useRef(null);

  const requestPath = useMemo(() => {
    if (endpoint === '/v1/gi/:appNo') {
      return `/v1/gi/${encodeURIComponent(appNo.trim() || '1055')}`;
    }
    if (endpoint === '/v1/gi') {
      const p = new URLSearchParams();
      if (q.trim()) p.set('q', q.trim());
      if (stateFilter) p.set('state', stateFilter);
      if (goodsFilter) p.set('goods', goodsFilter);
      if (limit) p.set('limit', limit);
      const qs = p.toString();
      return qs ? `/v1/gi?${qs}` : '/v1/gi';
    }
    return endpoint;
  }, [endpoint, q, stateFilter, goodsFilter, appNo, limit]);

  async function runRequest(pathToFetch) {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setLoading(true);
    setError('');
    try {
      const payload = await apiGet(pathToFetch, { signal: controller.signal });
      setResult(payload);
    } catch (err) {
      if (err.name === 'AbortError') return;
      setError(`${err.code}: ${err.message}`);
      setResult(err.payload ?? null);
    } finally {
      if (controllerRef.current === controller) {
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    runRequest(requestPath);
    return () => controllerRef.current?.abort();
  }, []);

  const curlCmd = `curl -s "${origin}${requestPath}"`;
  const jsCmd = `const res = await fetch("${origin}${requestPath}");\nconst data = await res.json();`;

  return (
    <div className="container">
      <h1>Interactive API Playground</h1>
      <p className="hero-lead">
        Build and run live GET requests against the local or production <code>/v1</code> API with zero authentication.
      </p>

      <section className="panel">
        <div className="filter-bar">
          <CustomSelect
            id="pg-endpoint"
            label="Endpoint"
            value={endpoint}
            onChange={(val) => setEndpoint(val || '/v1/gi')}
            allLabel="/v1/gi (Search & Filter)"
            options={[
              { value: '/v1/gi/:appNo', label: '/v1/gi/:appNo (Lookup)' },
              { value: '/v1/states', label: '/v1/states (State Counts)' },
              { value: '/v1/categories', label: '/v1/categories (Goods Classes)' },
              { value: '/v1/meta', label: '/v1/meta (Provenance)' },
            ]}
          />

          {endpoint === '/v1/gi' && (
            <>
              <div className="field">
                <label htmlFor="pg-q">Query (q)</label>
                <input
                  id="pg-q"
                  className="input"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Silk, Rice, Tea..."
                />
              </div>
              <CustomSelect
                id="pg-state"
                label="State (state)"
                value={stateFilter}
                onChange={setStateFilter}
                options={snapshot.states.map((s) => s.state)}
                allLabel="Any state"
              />
            </>
          )}

          {endpoint === '/v1/gi/:appNo' && (
            <div className="field">
              <label htmlFor="pg-appno">Application No. (appNo)</label>
              <input
                id="pg-appno"
                className="input"
                value={appNo}
                onChange={(e) => setAppNo(e.target.value)}
                placeholder="1055 or 115"
              />
            </div>
          )}

          <button type="button" className="btn btn-primary" onClick={() => runRequest(requestPath)}>
            {loading ? 'Running...' : 'Send Request'}
          </button>
        </div>

        {endpoint === '/v1/gi' && (
          <div className="two-col" style={{ marginTop: '0.75rem' }}>
            <CustomSelect
              id="pg-goods"
              label="Goods Class (goods)"
              value={goodsFilter}
              onChange={setGoodsFilter}
              options={snapshot.categories.map((c) => c.goods)}
              allLabel="Any class"
            />
            <div className="field">
              <label htmlFor="pg-limit">Limit (1–100)</label>
              <input
                id="pg-limit"
                className="input"
                type="number"
                min="1"
                max="100"
                value={limit}
                onChange={(e) => setLimit(e.target.value)}
              />
            </div>
          </div>
        )}
      </section>

      {error && (
        <div className="error-box" role="alert">
          {error}
        </div>
      )}

      <section className="two-col" style={{ marginBottom: '1.5rem' }}>
        <CodeSnippet label="cURL" code={curlCmd} />
        <CodeSnippet label="JavaScript (fetch)" code={jsCmd} />
      </section>

      <section className="panel">
        <h2>Response Payload</h2>
        <JsonViewer data={result ?? { message: 'Run a request to inspect JSON output.' }} />
      </section>
    </div>
  );
}
