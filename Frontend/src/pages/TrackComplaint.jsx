import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FaSearch } from 'react-icons/fa';
import { getCluster } from '../lib/api';
import './TrackComplaint.css';

const statusOrder = ['Pending', 'Assigned', 'In Progress', 'Resolved', 'Closed'];
const formatCategory = (category = '') => category.replaceAll('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

export default function TrackComplaint() {
  const [searchParams, setSearchParams] = useSearchParams();
  const issueId = searchParams.get('id') || '';
  const [searchTerm, setSearchTerm] = useState(issueId);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(Boolean(issueId));
  const [lookupVersion, setLookupVersion] = useState(0);

  useEffect(() => {
    if (!issueId) return undefined;

    let active = true;
    getCluster(issueId)
      .then((issue) => { if (active) setSelectedComplaint(issue); })
      .catch((error) => {
        if (active) {
          setSelectedComplaint(null);
          setErrorMessage(error.message === 'Issue not found.' ? 'No issue matches that number.' : error.message);
        }
      })
      .finally(() => { if (active) setIsLoading(false); });
      return () => { active = false; };
      }, [issueId, lookupVersion]);

  const handleSearch = (event) => {
    event.preventDefault();
    const normalizedSearch = searchTerm.trim().toUpperCase();
    if (normalizedSearch) {
      setErrorMessage('');
      setIsLoading(true);
      setSearchParams({ id: normalizedSearch });
      if (normalizedSearch === issueId) setLookupVersion((version) => version + 1);
    }
  };

  const timelineSteps = statusOrder.map((status, index) => {
    const isActive = selectedComplaint?.status === status;
    const isCompleted = statusOrder.indexOf(selectedComplaint?.status || 'Pending') > index;

    return {
      label: status,
      state: isActive ? 'active' : isCompleted ? 'done' : 'pending',
    };
  });

  return (
    <div className="track-page">
      <header className="page-heading track-heading">
        <p className="eyebrow">Issues</p>
        <h1>Track an issue.</h1>
        <p>Enter an issue ID.</p>
      </header>

      <section className="track-search glass-surface">
        <div className="search-row">
          <input
            type="text"
            aria-label="Issue number"
            placeholder="Issue ID"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
          <form onSubmit={handleSearch}>
            <button className="search-btn" type="submit" disabled={!searchTerm.trim() || isLoading}>
              <FaSearch aria-hidden="true" /> {isLoading ? 'Searching' : 'Find issue'}
            </button>
          </form>
        </div>
        {errorMessage && <div className="track-error" role="alert">{errorMessage}</div>}
      </section>

      {selectedComplaint && selectedComplaint.issue_id === issueId ? (
        <>
          <section className="tracked-issue glass-surface">
            <div className="tracked-issue-top">
              <div>
                <p className="eyebrow">{formatCategory(selectedComplaint.category)}</p>
                <h2>{selectedComplaint.issue_id}</h2>
              </div>
              <span className={`status-label status-${selectedComplaint.status.toLowerCase().replaceAll(' ', '-')}`}>
                {selectedComplaint.status}
              </span>
            </div>
            <p className="tracked-description">{selectedComplaint.description}</p>
            <dl className="issue-meta">
              <div><dt>Location</dt><dd>{selectedComplaint.address || 'Location not provided'}</dd></div>
              <div><dt>Reports</dt><dd>{selectedComplaint.report_count}</dd></div>
              <div><dt>Reported</dt><dd>{new Date(selectedComplaint.created_at).toLocaleDateString()}</dd></div>
            </dl>
            {selectedComplaint.latitude != null && selectedComplaint.longitude != null && (
              <section className="issue-location" aria-label="Exact issue location">
                <div>
                  <span>Exact coordinates</span>
                  <strong>{Number(selectedComplaint.latitude).toFixed(6)}, {Number(selectedComplaint.longitude).toFixed(6)}</strong>
                </div>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${selectedComplaint.latitude},${selectedComplaint.longitude}`)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open in Maps
                </a>
              </section>
            )}
            {selectedComplaint.evidence_urls?.length > 0 && (
              <section className="issue-evidence" aria-label="Reported issue photos">
                <div className="evidence-heading">
                  <h3>Photos</h3>
                  <span>{selectedComplaint.photo_count} image{selectedComplaint.photo_count === 1 ? '' : 's'}</span>
                </div>
                <div className="evidence-grid">
                  {selectedComplaint.evidence_urls.map((url, index) => (
                    <a key={url} href={url} target="_blank" rel="noreferrer">
                      <img src={url} alt={`Reported issue photo ${index + 1}`} />
                    </a>
                  ))}
                </div>
              </section>
            )}
            <div className="issue-progress">
              <div className="progress-heading"><h3>Progress</h3><span>{selectedComplaint.status}</span></div>
              <ol className="timeline" aria-label="Issue status timeline">
                {timelineSteps.map((step) => (
                  <li key={step.label} className={`timeline-step ${step.state}`}>
                    <span className="timeline-dot" aria-hidden="true" />
                    <strong>{step.label}</strong>
                    <span className="timeline-state">{step.state === 'active' ? 'Current' : step.state === 'done' ? 'Complete' : 'Upcoming'}</span>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        </>
      ) : !errorMessage && !isLoading ? (
        <section className="track-empty glass-surface">
          <span className="track-empty-number">01</span>
          <div>
            <h2>Search by issue ID.</h2>
          </div>
        </section>
      ) : null}
    </div>
  );
}
