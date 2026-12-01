import { Link } from 'react-router-dom';
import '../styles/ErrorPages.css';
export default function NotFound() {
  return <main className="tasky-error-page"><div><span className="tasky-error-code">404 / NOT FOUND</span><h1>This page does not exist.</h1><p>The address may be incorrect, or the page may have been moved.</p><Link to="/dashboard">Return to overview</Link></div></main>;
}
