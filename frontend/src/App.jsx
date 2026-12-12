import { useEffect, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';
import Footer from './components/Footer';
import Navbar from './components/Navbar';
import { apiGet } from './lib/api';
import { usePageMeta } from './lib/seo';
import DocsPage from './pages/DocsPage';
import GiTagListPage from './pages/GiTagListPage';
import GuidesPage from './pages/GuidesPage';
import HomePage from './pages/HomePage';
import NotFoundPage from './pages/NotFoundPage';
import PlaygroundPage from './pages/PlaygroundPage';
import StatusPage from './pages/StatusPage';
import AboutPage from './pages/AboutPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export function AppContent() {
  usePageMeta();
  const { pathname } = useLocation();
  const [healthStatus, setHealthStatus] = useState('operational');

  useEffect(() => {
    const controller = new AbortController();
    apiGet('/health', { signal: controller.signal })
      .then(() => setHealthStatus('operational'))
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setHealthStatus('offline');
      });
    return () => controller.abort();
  }, []);

  return (
    <div className="page">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Navbar healthStatus={healthStatus} />
      <main id="main">
        <ScrollToTop />
        <ErrorBoundary key={pathname}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/docs" element={<DocsPage />} />
            <Route path="/gi-tag-list" element={<GiTagListPage />} />
            <Route path="/playground" element={<PlaygroundPage />} />
            <Route path="/guides" element={<GuidesPage />} />
            <Route path="/guides/:id" element={<GuidesPage />} />
            <Route path="/status" element={<StatusPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </ErrorBoundary>
      </main>
      <Footer />
    </div>
  );
}

export default AppContent;
