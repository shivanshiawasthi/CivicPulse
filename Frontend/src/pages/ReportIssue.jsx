import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FaCheck, FaImage, FaLocationArrow, FaPaperPlane, FaTimes } from 'react-icons/fa';
import { apiRequest } from '../lib/api';
import './ReportIssue.css';

const categories = [
  ['roads', 'Roads & sidewalks'],
  ['waste', 'Waste & sanitation'],
  ['water', 'Water & drainage'],
  ['lighting', 'Street lighting'],
  ['public-space', 'Parks & public spaces'],
  ['other', 'Other'],
];

export default function ReportIssue() {
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [coordinates, setCoordinates] = useState(null);
  const [images, setImages] = useState([]);
  const [locationState, setLocationState] = useState('idle');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [result, setResult] = useState(null);

  const detectLocation = () => {
    if (!navigator.geolocation) {
      setErrorMessage('Location detection is not available in this browser. You can still enter an address.');
      return;
    }
    setLocationState('loading');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setCoordinates({ latitude: coords.latitude, longitude: coords.longitude });
        setLocationState('ready');
        setErrorMessage('');
      },
      () => {
        setLocationState('error');
        setErrorMessage('Location permission was not granted. Add an address to continue.');
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const handleImages = (event) => {
    const selected = Array.from(event.target.files || []);
    setImages((current) => [...current, ...selected].slice(0, 3));
    event.target.value = '';
  };

  const removeImage = (indexToRemove) => {
    setImages((current) => current.filter((_, index) => index !== indexToRemove));
  };

  const submitReport = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    setIsSubmitting(true);

    const formData = new FormData();
    formData.set('category', category);
    formData.set('description', description);
    formData.set('address', address);
    if (coordinates) {
      formData.set('latitude', String(coordinates.latitude));
      formData.set('longitude', String(coordinates.longitude));
    }
    images.forEach((image) => formData.append('images', image));

    try {
      const response = await apiRequest('/api/reports', { method: 'POST', body: formData });
      setResult(response);
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (result) {
    return (
      <section className="report-page report-success-page">
        <div className="report-success">
          <div className="success-mark"><FaCheck aria-hidden="true" /></div>
          <p className="eyebrow">Submitted</p>
          <h1>Report received.</h1>
          <p>{result.message}</p>
          <div className="issue-reference">
            <span>Issue number</span>
            <strong>{result.issue.issue_id}</strong>
          </div>
          <Link className="button button-primary" to={`/track?id=${result.issue.issue_id}`}>
            Track issue
          </Link>
          <button className="text-button" type="button" onClick={() => setResult(null)}>
            New report
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="report-page">
      <header className="page-heading report-heading">
        <p className="eyebrow">New report</p>
        <h1>Report an issue.</h1>
        <p>Add a description and location. A photo is optional.</p>
      </header>

      <form className="report-layout" onSubmit={submitReport}>
        <div className="report-main">
          <section className="report-section">
            <div className="section-index">01</div>
            <div className="section-content">
              <h2>Describe the issue</h2>
              <p>Select a type and describe it.</p>
              <label className="field-label" htmlFor="category">Issue type</label>
              <select id="category" value={category} onChange={(event) => setCategory(event.target.value)} required>
                <option value="" disabled>Select a category</option>
                {categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
              <label className="field-label" htmlFor="description">What happened?</label>
              <textarea
                id="description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                minLength={8}
                maxLength={2000}
                placeholder="For example: a deep pothole is blocking the bike lane outside the library."
                required
              />
              <span className="field-hint">{description.length}/2000 characters</span>
            </div>
          </section>

          <section className="report-section">
            <div className="section-index">02</div>
            <div className="section-content">
              <h2>Add photos</h2>
              <p>Up to three photos. 8 MB each.</p>
              <label className="upload-control" htmlFor="evidence-images">
                <FaImage aria-hidden="true" />
                <span>{images.length ? 'Add another photo' : 'Choose photos'}</span>
                <input id="evidence-images" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={handleImages} />
              </label>
              {images.length > 0 && (
                <ul className="selected-images">
                  {images.map((image, index) => (
                    <li key={`${image.name}-${index}`}>
                      <span>{image.name}</span>
                      <button type="button" aria-label={`Remove ${image.name}`} onClick={() => removeImage(index)}>
                        <FaTimes aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <section className="report-section">
            <div className="section-index">03</div>
            <div className="section-content">
              <h2>Location</h2>
              <p>Add GPS or an address.</p>
              <button className={`location-control ${locationState === 'ready' ? 'is-ready' : ''}`} type="button" onClick={detectLocation} disabled={locationState === 'loading'}>
                <FaLocationArrow aria-hidden="true" />
                {locationState === 'loading' ? 'Finding your location…' : locationState === 'ready' ? 'Location attached' : 'Use my current location'}
              </button>
              {coordinates && <span className="field-hint">GPS coordinates attached</span>}
              <label className="field-label" htmlFor="address">Address or nearby landmark</label>
              <input id="address" type="text" maxLength={240} value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Street, intersection, or landmark" />
            </div>
          </section>
        </div>

        <aside className="report-aside glass-surface">
          <div className="report-aside-top">
            <span className="aside-label">Before sending</span>
            <h2>Include a nearby landmark.</h2>
            <p>It helps crews locate the issue.</p>
          </div>
          {errorMessage && <div className="form-error" role="alert">{errorMessage}</div>}
          <button className="button button-primary submit-report" type="submit" disabled={isSubmitting}>
            <FaPaperPlane aria-hidden="true" />
            {isSubmitting ? 'Sending…' : 'Send report'}
          </button>
          <p className="privacy-note">Your location is only included when you choose to share it.</p>
        </aside>
      </form>
    </div>
  );
}
