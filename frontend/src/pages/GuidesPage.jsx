import { Link, useParams } from 'react-router-dom';
import CodeSnippet from '../components/CodeSnippet';
import { GUIDES } from '../content/guidesData';
import NotFoundPage from './NotFoundPage';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function formatDisplayDate(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value || '');
  return `${String(d.getUTCDate()).padStart(2, '0')} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export default function GuidesPage() {
  const { id } = useParams();
  const matched = id ? GUIDES.find((g) => g.id === id) : GUIDES[0];
  if (!matched) {
    return <NotFoundPage />;
  }
  const active = matched;

  return (
    <div className="container">
      <div className="guides-layout">
        <aside className="guides-nav" aria-label="Technical guides">
          {GUIDES.map((guide) => (
            <Link
              key={guide.id}
              to={`/guides/${guide.id}`}
              className={`guide-link${guide.id === active.id ? ' active' : ''}`}
            >
              <div className="guide-link-meta">
                {guide.category} · {guide.readTime}
              </div>
              <strong>{guide.title}</strong>
            </Link>
          ))}
        </aside>

        <article className="panel guide-article">
          <div className="guide-link-meta">
            {active.category} · {active.date} · {active.readTime}
          </div>
          <h1>{active.title}</h1>
          <p style={{ fontSize: '0.88rem', opacity: 0.78, margin: '4px 0 8px' }}>{`Last updated: ${formatDisplayDate(active.date)}`}</p>
          <p className="hero-lead">{active.summary}</p>
          {active.sections.map((section) => (
            <section key={section.heading} style={{ marginTop: '1.25rem' }}>
              <h2>{section.heading}</h2>
              <p>{section.content}</p>
              {section.code && <CodeSnippet label="Example" code={section.code} />}
            </section>
          ))}
        </article>
      </div>
    </div>
  );
}
