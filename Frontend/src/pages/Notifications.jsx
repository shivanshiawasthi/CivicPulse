import { Link } from 'react-router-dom';
import { FaBell, FaArrowRight } from 'react-icons/fa';
import './Account.css';

export default function Notifications() {
  return (
    <div className="notifications-page">
      <header className="page-heading">
        <p className="eyebrow">Account</p>
        <h1>Notifications</h1>
      </header>
      <section className="notification-empty">
        <span className="notification-empty-icon"><FaBell aria-hidden="true" /></span>
        <div>
          <h2>No notifications.</h2>
          <p>Notifications are not active yet.</p>
          <Link className="account-link" to="/dashboard">View issues <FaArrowRight aria-hidden="true" /></Link>
        </div>
      </section>
    </div>
  );
}
