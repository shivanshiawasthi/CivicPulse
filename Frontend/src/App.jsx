import { useEffect, useState } from 'react';
import { NavLink, Routes, Route, Link } from 'react-router-dom';
import { FaBell, FaChartBar, FaHome, FaPlus, FaSearch, FaUserCircle } from 'react-icons/fa';
import './App.css';
import routes from './app/routes';
import './app/GlassTheme.css';
import { hasAccessToken } from './lib/api';

export default function App() {
  const [isSignedIn, setIsSignedIn] = useState(hasAccessToken);

  useEffect(() => {
    const syncAuthState = () => setIsSignedIn(hasAccessToken());
    window.addEventListener('civicpulse-auth-changed', syncAuthState);
    window.addEventListener('storage', syncAuthState);
    return () => {
      window.removeEventListener('civicpulse-auth-changed', syncAuthState);
      window.removeEventListener('storage', syncAuthState);
    };
  }, []);

  return (
    <div className="app">
      <header className="site-header">
        <nav className="navbar" aria-label="Main navigation">
          <Link className="brand" to="/" aria-label="CivicPulse home">
            <span className="brand-mark" aria-hidden="true">C</span>
            <span>Civic<span>Pulse</span></span>
          </Link>
          <div className="nav-links">
            <NavLink to="/" end><FaHome aria-hidden="true" /> Home</NavLink>
            <NavLink to="/dashboard"><FaChartBar aria-hidden="true" /> Overview</NavLink>
            <NavLink to="/track"><FaSearch aria-hidden="true" /> Track</NavLink>
          </div>
          <div className="nav-actions">
            <Link className="nav-icon" to="/notifications" aria-label="Notifications" title="Notifications">
              <FaBell aria-hidden="true" />
            </Link>
            <Link className="nav-icon" to={isSignedIn ? '/profile' : '/login'} aria-label={isSignedIn ? 'Your profile' : 'Sign in'} title={isSignedIn ? 'Your profile' : 'Sign in'}>
              <FaUserCircle aria-hidden="true" />
            </Link>
            <NavLink className="nav-report" to="/report"><FaPlus aria-hidden="true" /> Report</NavLink>
          </div>
        </nav>
      </header>

      <main className="site-main">
        <Routes>
          {routes.map((route) => (
            <Route key={route.path} path={route.path} element={route.element} />
          ))}
        </Routes>
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <Link className="brand footer-brand" to="/">
            <span className="brand-mark" aria-hidden="true">C</span>
            <span>Civic<span>Pulse</span></span>
          </Link>
          <p>Public issue reporting</p>
        </div>
      </footer>
    </div>
  );
}