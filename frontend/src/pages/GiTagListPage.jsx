import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import CodeSnippet from '../components/CodeSnippet';
import giData from '../generated/gi-tag-list.json';
import { useOrigin } from '../lib/site';

export default function GiTagListPage() {
  const origin = useOrigin();
  const [selectedState, setSelectedState] = useState('ALL');
  const [selectedGoods, setSelectedGoods] = useState('ALL');
  const [searchText, setSearchText] = useState('');

  const filteredTags = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return giData.tags.filter((tag) => {
      if (selectedState !== 'ALL' && !(tag.states || []).includes(selectedState)) return false;
      if (selectedGoods !== 'ALL' && tag.goods !== selectedGoods) return false;
      if (q && !`${tag.name} ${tag.app_no} ${(tag.states || []).join(' ')} ${tag.goods}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [selectedState, selectedGoods, searchText]);

  return (
    <div className="container">
      <section className="hero-ledger">
        <h1>GI tag list of India, state wise</h1>
        <p className="hero-lead">
          {giData.meta.count.toLocaleString('en-IN')} registered Geographical Indications across {giData.meta.state_count}{' '}
          States and Union Territories from {giData.meta.attribution} (source file updated{' '}
          {giData.meta.source_last_modified}).
        </p>

        <div className="hero-actions" style={{ marginBottom: 14 }}>
          {giData.states.slice(0, 12).map((s) => (
            <button
              key={s.state}
              type="button"
              className={selectedState === s.state ? 'btn btn-primary' : 'btn btn-secondary'}
              onClick={() => setSelectedState(selectedState === s.state ? 'ALL' : s.state)}
            >
              {s.state} ({s.count})
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 12 }}>
          <label>
            <span>State / UT</span>
            <select value={selectedState} onChange={(e) => setSelectedState(e.target.value)}>
              <option value="ALL">All States / UTs ({giData.meta.count})</option>
              {giData.states.map((s) => (
                <option key={s.state} value={s.state}>
                  {s.state} ({s.count})
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Goods Class</span>
            <select value={selectedGoods} onChange={(e) => setSelectedGoods(e.target.value)}>
              <option value="ALL">All Classes</option>
              {giData.categories.map((c) => (
                <option key={c.goods} value={c.goods}>
                  {c.goods} ({c.count})
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Filter by GI name or app no.</span>
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="e.g. Darjeeling Tea, Mysore Silk"
            />
          </label>
        </div>

        <p className="muted">
          Showing {filteredTags.length.toLocaleString('en-IN')} of {giData.tags.length.toLocaleString('en-IN')}{' '}
          registered GI tags.
        </p>
      </section>

      <section>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Sl. No.</th>
                <th>App. No.</th>
                <th>GI Product Name</th>
                <th>Goods Class</th>
                <th>State / UT</th>
                <th>Filing Date</th>
              </tr>
            </thead>
            <tbody>
              {filteredTags.map((tag) => (
                <tr key={tag.sl_no}>
                  <td>{tag.sl_no}</td>
                  <td>{tag.app_no}</td>
                  <td>{tag.name}</td>
                  <td>{tag.goods}</td>
                  <td>{(tag.states || []).join(', ')}</td>
                  <td>{tag.filing_date || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2>Use this as an API</h2>
        <p>Filter registered GI tags by state or goods class over keyless JSON.</p>
        <CodeSnippet label="Example curl" code={`curl "${origin}/v1/gi?state=Karnataka&limit=25"`} />
        <p>
          <Link to="/docs">Read /v1/gi &amp; /v1/states documentation</Link>
        </p>
      </section>
    </div>
  );
}
