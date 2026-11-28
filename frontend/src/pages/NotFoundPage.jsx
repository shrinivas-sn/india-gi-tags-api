import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="container">
      <section className="panel">
        <h1>Page not found</h1>
        <p className="hero-lead">
          That route does not exist on the India GI Tags portal. Explore the searchable GI registry or open the API
          documentation.
        </p>
        <div className="hero-actions" style={{ marginBottom: 0 }}>
          <Link className="btn btn-primary" to="/">
            Back to GI Registry
          </Link>
          <Link className="btn btn-secondary" to="/docs">
            API Reference
          </Link>
        </div>
      </section>
    </div>
  );
}
