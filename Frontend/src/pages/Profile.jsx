import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaArrowRight, FaSignOutAlt } from 'react-icons/fa';
import { apiRequest, clearAccessToken, hasAccessToken } from '../lib/api';
import './Account.css';

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(hasAccessToken());
  const navigate = useNavigate();

  useEffect(() => {
    if (!hasAccessToken()) return undefined;
    let active = true;
    apiRequest('/api/auth/me')
      .then((user) => { if (active) setProfile(user); })
      .catch((error) => { if (active) setErrorMessage(error.message); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, []);

  const signOut = () => {
    clearAccessToken();
    navigate('/');
  };

  return (
    <div className="account-page">
      <header className="page-heading">
        <p className="eyebrow">Account</p>
        <h1>Profile</h1>
      </header>
      {profile ? (
        <section className="account-record">
          <div className="account-monogram" aria-hidden="true">{profile.name.slice(0, 1).toUpperCase()}</div>
          <div className="account-details">
            <h2>{profile.name}</h2>
            <p>{profile.role === 'citizen' ? 'Community member' : profile.role}</p>
            <dl>
              <div><dt>Email</dt><dd>{profile.email}</dd></div>
              <div><dt>Phone</dt><dd>{profile.phone || 'Not added'}</dd></div>
            </dl>
            <button className="account-logout" type="button" onClick={signOut}><FaSignOutAlt aria-hidden="true" /> Sign out</button>
          </div>
        </section>
      ) : (
        <section className="account-empty" aria-live="polite">
          <h2>{isLoading ? 'Loading your account…' : errorMessage ? 'Sign in again to continue.' : 'You are not signed in.'}</h2>
          <p>{errorMessage || 'Sign in to view your profile.'}</p>
          <Link className="account-link" to="/login">Go to sign in <FaArrowRight aria-hidden="true" /></Link>
        </section>
      )}
    </div>
  );
}
