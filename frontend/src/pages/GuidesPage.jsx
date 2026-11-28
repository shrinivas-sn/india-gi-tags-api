import { Link, useParams } from 'react-router-dom';
import CodeSnippet from '../components/CodeSnippet';
import { GUIDES } from '../content/guidesData';
import NotFoundPage from './NotFoundPage';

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
