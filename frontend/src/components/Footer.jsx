import { Link } from 'react-router-dom';
import { SOURCE_AUTHORITY, SOURCE_POLICY_URL } from '../content/site';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div>
          <strong>Source attribution:</strong> {SOURCE_AUTHORITY}.{' '}
          <a href={SOURCE_POLICY_URL} target="_blank" rel="noreferrer">
            IP India Copyright Policy
          </a>
        </div>
        <div className="footer-links">
          <Link to="/docs">API Reference</Link>
          <Link to="/playground">Playground</Link>
          <Link to="/guides">Guides</Link>
          <Link to="/status">Status</Link>
        </div>
      </div>
    </footer>
  );
}
