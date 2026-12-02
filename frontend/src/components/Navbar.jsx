import { Link, NavLink } from 'react-router-dom';
import { SITE_NAME } from '../content/site';
import StatusBadge from './StatusBadge';

export default function Navbar({ healthStatus }) {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link className="brand" to="/">
          <span className="brand-mark" aria-hidden="true">GI</span>
          <span>{SITE_NAME}</span>
        </Link>
        <nav className="nav-links" aria-label="Main navigation">
          <NavLink className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`} to="/" end>
            Registry
          </NavLink>
          <NavLink className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`} to="/playground">
            Playground
          </NavLink>
          <NavLink className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`} to="/docs">
            Docs
          </NavLink>
          <NavLink className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`} to="/guides">
            Guides
          </NavLink>
          <NavLink className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`} to="/about">
            About
          </NavLink>
          <NavLink className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`} to="/status">
            Status
          </NavLink>
          <StatusBadge status={healthStatus} />
        </nav>
      </div>
    </header>
  );
}
