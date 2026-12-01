import BrandLogo from '../components/BrandLogo';
import { useState, type FormEvent } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff } from 'react-feather';
import { registerUser } from '../services/authService';
import PrivacyTermsModal from '../components/PrivacyTermsModal';
import '../styles/Auth.css';

export default function RegisterForm() {
  const [form, setForm] = useState({ firstName: '', lastName: '', username: '', password: '', confirmPassword: '' });
  const [agree, setAgree] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) { setError('Passwords do not match'); return; }
    if (!agree) { setError('Review and accept the terms to continue'); return; }
    setBusy(true);
    try {
      const response = await registerUser(form);
      if (!response.data?.success) { setError(response.data?.message || 'Unable to create account'); return; }
      navigate('/login', { replace: true });
    } catch (reason: unknown) {
      if (axios.isAxiosError<{message?: string; errors?: string[]}>(reason))
        setError(reason.response?.data?.errors?.join('. ') || reason.response?.data?.message || 'Registration failed');
      else setError('Registration failed. Try again.');
    } finally { setBusy(false); }
  }

  return <main className="tasky-auth-page tasky-register-page"><div className="tasky-auth-panel">
    <div className="tasky-auth-brand"><BrandLogo/> tasky</div>
    <div className="tasky-auth-label">NEW ACCOUNT</div><h1>Create your account</h1><p className="tasky-auth-intro">Set up your workspace in a few steps.</p>
    <form className="tasky-auth-form" onSubmit={submit}>
      {error && <div className="tasky-auth-error" role="alert">{error}</div>}
      <div className="tasky-auth-pair"><div><label htmlFor="first-name">First name</label><input id="first-name" required autoComplete="given-name" value={form.firstName} onChange={e => setForm(v => ({...v,firstName:e.target.value}))}/></div><div><label htmlFor="last-name">Last name</label><input id="last-name" required autoComplete="family-name" value={form.lastName} onChange={e => setForm(v => ({...v,lastName:e.target.value}))}/></div></div>
      <label htmlFor="register-email">Email address</label><input id="register-email" type="email" required autoComplete="email" value={form.username} onChange={e => setForm(v => ({...v,username:e.target.value}))}/>
      <label htmlFor="register-pass">Password</label><div className="tasky-auth-password"><input id="register-pass" type={visible ? 'text' : 'password'} required minLength={8} autoComplete="new-password" value={form.password} onChange={e => setForm(v => ({...v,password:e.target.value}))}/><button type="button" onClick={() => setVisible(v=>!v)} aria-label={visible?'Hide password':'Show password'}>{visible?<EyeOff size={17}/>:<Eye size={17}/>}</button></div>
      <small className="tasky-auth-hint">At least 8 characters, with uppercase, lowercase, and a number.</small>
      <label htmlFor="confirm-pass">Confirm password</label><input id="confirm-pass" type={visible ? 'text' : 'password'} required minLength={8} autoComplete="new-password" value={form.confirmPassword} onChange={e => setForm(v => ({...v,confirmPassword:e.target.value}))}/>
      <label className="tasky-auth-terms"><input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)}/> <span>I agree to the <button type="button" onClick={() => setShowTerms(true)}>privacy policy and terms</button>.</span></label>
      <button className="tasky-auth-submit" type="submit" disabled={busy}>{busy ? 'Creating account…' : 'Create account'} <ArrowRight size={16}/></button>
    </form><p className="tasky-auth-foot">Already registered? <Link to="/login">Sign in</Link></p>
    <PrivacyTermsModal show={showTerms} onHide={() => setShowTerms(false)} />
  </div><div className="tasky-auth-aside"><div className="tasky-auth-aside-content"><span className="tasky-auth-aside-top">TASK MANAGEMENT / 01</span><div className="tasky-auth-aside-rule"/><h2>Every task has a place.</h2><p>Create a clear record of work, assignments, and progress.</p><span className="tasky-auth-aside-bottom">Tasky · Workspace</span></div></div></main>;
}
