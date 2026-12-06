import { Link } from 'react-router-dom';
import identity from '../content/identity.json';
import { SOURCE_AUTHORITY, SOURCE_POLICY_URL } from '../content/site';

export default function Footer() {
  const { person, project } = identity;
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-grid">
          <div className="footer-meta">
            <p className="footer-builder">
              Built and maintained by <a href={person.url}>{person.name}</a>
            </p>
            <p className="footer-attribution">
              <strong>Source attribution:</strong> {SOURCE_AUTHORITY}.{' '}
              <a href={SOURCE_POLICY_URL} target="_blank" rel="noopener noreferrer">
                IP India Copyright Policy
              </a>
            </p>
          </div>

          <nav className="footer-nav" aria-label="Footer navigation">
            <Link to="/about">About &amp; contact</Link>
            <a href={project.repo} target="_blank" rel="noopener noreferrer">
              Source on GitHub
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
