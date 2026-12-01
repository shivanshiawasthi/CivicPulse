import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaArrowRight, FaRegCompass } from 'react-icons/fa';
import { getClusters, getDashboardStats } from '../lib/api';
import './Home.css';

const formatCategory = (category = '') => category.replaceAll('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
const formatDate = (date) => new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

export default function Home() {
  const [stats, setStats] = useState(null);
  const [issues, setIssues] = useState([]);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([getDashboardStats(), getClusters()])
      .then(([nextStats, nextIssues]) => {
        if (active) {
          setStats(nextStats);
          setIssues(nextIssues.slice(0, 4));
        }
      })
      .catch(() => {
        if (active) setLoadError(true);
      });
    return () => { active = false; };
  }, []);

  return (
    <div className="home-page">
      <section className="home-intro">
        <div className="home-copy">
          <p className="eyebrow">CivicPulse</p>
          <h1>Report an issue.<br /><em>Track its progress.</em></h1>
          <p className="home-lede">Share a location, description, or photo with your local team.</p>
          <div className="home-actions">
            <Link className="home-primary" to="/report">Report issue <FaArrowRight aria-hidden="true" /></Link>
            <Link className="home-secondary" to="/track">Track issue</Link>
          </div>
        </div>
        <aside className="pulse-panel glass-surface" aria-label="Issue overview">
          <div className="pulse-panel-head">
            <span className="pulse-icon"><FaRegCompass aria-hidden="true" /></span>
            <span>Issue overview</span>
          </div>
          <div className="pulse-big-number">{stats ? stats.total_issues : '—'}</div>
          <p>reported issues</p>
          <div className="pulse-divider" />
          <div className="pulse-metrics">
            <div><strong>{stats ? stats.in_progress : '—'}</strong><span>In progress</span></div>
            <div><strong>{stats ? stats.resolved : '—'}</strong><span>Resolved</span></div>
            <div><strong>{stats ? stats.total_reports : '—'}</strong><span>Citizen reports</span></div>
          </div>
          <Link to="/dashboard" className="pulse-link">View all <FaArrowRight aria-hidden="true" /></Link>
        </aside>
      </section>

      <section className="issue-feed">
        <div className="feed-heading">
          <div>
            <p className="eyebrow">Issues</p>
            <h2>Recent reports</h2>
          </div>
          <Link to="/dashboard">All issues <FaArrowRight aria-hidden="true" /></Link>
        </div>
        {issues.length > 0 ? (
          <div className="issue-list">
            {issues.map((issue) => (
              <Link className="issue-row" key={issue.issue_id} to={`/track?id=${issue.issue_id}`}>
                <span className="issue-row-type">{formatCategory(issue.category)}</span>
                <span className="issue-row-description">{issue.description}</span>
                <span className={`status-label status-${issue.status.toLowerCase().replaceAll(' ', '-')}`}>{issue.status}</span>
                <span className="issue-row-date">{formatDate(issue.created_at)}</span>
                <FaArrowRight className="issue-row-arrow" aria-hidden="true" />
              </Link>
            ))}
          </div>
        ) : (
          <div className="feed-empty">
            <p>{loadError ? 'Issues unavailable.' : 'No reports yet.'}</p>
            <Link to="/report">Report an issue <FaArrowRight aria-hidden="true" /></Link>
          </div>
        )}
      </section>
    </div>
  );
}