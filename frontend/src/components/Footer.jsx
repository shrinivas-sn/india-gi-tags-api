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
            <p className="footer-nav-heading">Resources</p>
            <ul className="footer-nav-list">
              <li>
                <Link to="/about">About &amp; contact</Link>
              </li>
              <li>
                <Link to="/docs">API Reference</Link>
              </li>
              <li>
                <Link to="/playground">Playground</Link>
              </li>
              <li>
                <Link to="/guides">Guides</Link>
              </li>
              <li>
                <Link to="/status">Status</Link>
              </li>
              <li>
                <a href={project.repo} target="_blank" rel="noopener noreferrer">
                  Source on GitHub
                </a>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
