import { Link } from 'react-router-dom';
import '../styles/ErrorPages.css';
export default function Forbidden() {
  return <main className="tasky-error-page"><div><span className="tasky-error-code">403 / ACCESS</span><h1>You cannot open this page.</h1><p>Your account does not have permission to access this resource.</p><Link to="/dashboard">Return to overview</Link></div></main>;
}
