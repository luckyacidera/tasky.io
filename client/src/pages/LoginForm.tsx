import BrandLogo from '../components/BrandLogo';
import { useState, type FormEvent } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight } from 'react-feather';
import api from '../api/api';
import { useAuth } from '../context/AuthContext';
import type { LoginResponse } from '../interfaces/auth';
import '../styles/Auth.css';

export default function LoginForm() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { refreshUser } = useAuth();
  const navigate = useNavigate();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const response = await api.post<LoginResponse>('/api/User/Login', { username, password });
      if (!response.data.success) {
        setError(response.data.message || response.data.errors?.join('. ') || 'Invalid credentials');
        return;
      }
      if (!await refreshUser('login')) {
        setError('Unable to establish the session. Check API and cookie settings.');
        return;
      }
      navigate('/dashboard', { replace: true });
    } catch (reason: unknown) {
      const message = axios.isAxiosError<{message?: string; errors?: string[]}>(reason)
        ? reason.response?.data?.message || reason.response?.data?.errors?.join('. ')
        : undefined;
      setError(message || 'Sign in failed. Check your connection and try again.');
    } finally { setBusy(false); }
  }

  return <main className="tasky-auth-page">
    <div className="tasky-auth-panel">
      <div className="tasky-auth-brand"><BrandLogo/> tasky</div>
      <div className="tasky-auth-label">ACCOUNT ACCESS</div>
      <h1>Sign in to Tasky</h1><p className="tasky-auth-intro">Enter your account details to open your workspace.</p>
      <form onSubmit={submit} className="tasky-auth-form">
        {error && <div className="tasky-auth-error" role="alert">{error}</div>}
        <label htmlFor="email">Email address</label><input id="email" type="email" autoComplete="username" required value={username} onChange={e => setUsername(e.target.value)} placeholder="name@example.com" />
        <label htmlFor="password">Password</label><div className="tasky-auth-password"><input id="password" type={visible ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password"/><button type="button" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(v=>!v)}>{visible ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div>
        <button className="tasky-auth-submit" disabled={busy} type="submit">{busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={16}/></button>
      </form>
      <p className="tasky-auth-foot">New to Tasky? <Link to="/register">Create an account</Link></p>
    </div>
    <div className="tasky-auth-aside"><div className="tasky-auth-aside-content"><span className="tasky-auth-aside-top">TASK MANAGEMENT / 01</span><div className="tasky-auth-aside-rule"/><h2>A quieter place to get work done.</h2><p>Tasks, deadlines, and team progress. One organized workspace.</p><span className="tasky-auth-aside-bottom">Tasky · Workspace</span></div></div>
  </main>;
}
