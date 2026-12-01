import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaArrowRight } from 'react-icons/fa';
import { getClusters, getDashboardStats } from '../lib/api';
import './Dashboard.css';

const categoryName = (category = '') => category.replaceAll('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [issues, setIssues] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([getDashboardStats(), getClusters()])
      .then(([nextStats, nextIssues]) => {
        if (active) {
          setStats(nextStats);
          setIssues(nextIssues);
        }
      })
      .catch(() => { if (active) setLoadError(true); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, []);

  const statItems = [
    { title: 'Issues recorded', value: stats?.total_issues ?? '—' },
    { title: 'Awaiting action', value: stats?.pending ?? '—' },
    { title: 'In progress', value: stats?.in_progress ?? '—' },
    { title: 'Resolved', value: stats?.resolved ?? '—' },
  ];

  return (
    <div className="dashboard-page">
      <header className="dashboard-heading">
        <div>
          <p className="eyebrow">CivicPulse</p>
          <h1>Overview</h1>
        </div>
        <Link className="dashboard-action" to="/report">Report <FaArrowRight aria-hidden="true" /></Link>
      </header>

      <section className="stats-grid" aria-label="Issue statistics">
        {statItems.map((stat) => (
          <article className="stat-item" key={stat.title}>
            <span>{stat.title}</span>
            <strong>{isLoading ? '…' : stat.value}</strong>
          </article>
        ))}
      </section>

      <section className="dashboard-issues glass-surface">
        <div className="dashboard-section-heading">
          <div><p className="eyebrow">Public record</p><h2>Recent issues</h2></div>
          <span>{stats ? `${stats.total_reports} citizen reports` : 'Live issue list'}</span>
        </div>
        {loadError ? (
          <div className="dashboard-empty">Issues unavailable.</div>
        ) : issues.length ? (
          <div className="dashboard-table-wrap">
            <table className="dashboard-table">
            <thead>
              <tr>
                <th>Issue</th>
                <th>Type</th>
                <th>Location</th>
                <th>Reports</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {issues.map((issue) => (
                <tr key={issue.issue_id}>
                  <td><Link to={`/track?id=${issue.issue_id}`}>{issue.issue_id}</Link></td>
                  <td>{categoryName(issue.category)}</td>
                  <td>{issue.address || 'Not specified'}</td>
                  <td>{issue.report_count}</td>
                  <td>
                    <span className={`status-label status-${issue.status.toLowerCase().replaceAll(' ', '-')}`}>
                      {issue.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
            </table>
          </div>
        ) : (
          <div className="dashboard-empty">
            {isLoading ? 'Loading…' : 'No issues yet.'}
            {!isLoading && <Link to="/report">Report an issue <FaArrowRight aria-hidden="true" /></Link>}
          </div>
        )}
      </section>
    </div>
  );
}
