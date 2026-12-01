import { useState, type FormEvent } from 'react';
import axios from 'axios';
import { Check } from 'react-feather';
import api from '../api/api';
import { useAuth } from '../context/AuthContext';
import '../styles/Account.css';

function getError(error: unknown) {
  if (axios.isAxiosError<{ message?: string; errors?: string[] }>(error))
    return error.response?.data?.errors?.join('. ') || error.response?.data?.message || 'Request failed';
  return 'An unexpected error occurred';
}

import '../styles/Dashboard.css';

export default function AccountSettings() {
  const { user, refreshUser } = useAuth();
  const [firstName, setFirstName] = useState(user?.firstName ?? '');
  const [lastName, setLastName] = useState(user?.lastName ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function updateProfile(event: FormEvent) {
    event.preventDefault(); setError(''); setMessage(''); setSaving(true);
    try {
      const result = await api.patch('/api/User/Profile', { firstName, lastName });
      if (!result.data?.success) { setError(result.data?.message || 'Could not update profile'); return; }
      await refreshUser('profile-update');
      setMessage('Profile updated');
    } catch (reason) { setError(getError(reason)); }
    finally { setSaving(false); }
  }
  async function updatePassword(event: FormEvent) {
    event.preventDefault(); setError(''); setMessage('');
    if (newPassword !== confirmPassword) { setError('New passwords do not match'); return; }
    setSaving(true);
    try {
      const result = await api.post('/api/User/ChangePassword', { currentPassword, newPassword });
      if (!result.data?.success) { setError(result.data?.errors?.join('. ') || 'Unable to change password'); return; }
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword(''); setMessage('Password changed');
    } catch (reason) { setError(getError(reason)); }
    finally { setSaving(false); }
  }
  return <div className="tasky-account-page">
    <div className="tasky-page-head"><div><div className="tasky-eyebrow">WORKSPACE / SETTINGS</div><h1>Account settings</h1><p>Manage your personal information and password.</p></div></div>
    <div className="tasky-account-intro"><div className="tasky-account-avatar">{`${user?.firstName?.[0] || ''}${user?.lastName?.[0] || ''}`.toUpperCase()}</div><div><strong>{user?.firstName} {user?.lastName}</strong><span>{user?.email}</span><small>{user?.role === 'Admin' ? 'Administrator' : 'Member'} account</small></div></div>
    {error && <p className="tasky-settings-message error" role="alert">{error}</p>}
    {message && <p className="tasky-settings-message" role="status"><Check size={15}/>{message}</p>}
    <div className="tasky-account-settings-grid">
      <section className="tasky-settings-section"><div><h2>Profile information</h2><p>Your name appears on task assignments and comments.</p></div>
        <form onSubmit={updateProfile}><label htmlFor="profile-first">First name</label><input id="profile-first" required maxLength={80} value={firstName} onChange={e=>setFirstName(e.target.value)}/>
        <label htmlFor="profile-last">Last name</label><input id="profile-last" required maxLength={80} value={lastName} onChange={e=>setLastName(e.target.value)}/>
        <label htmlFor="profile-email">Email address</label><input id="profile-email" type="email" readOnly value={user?.email || ''}/><small className="tasky-field-help">Contact an administrator to change your account email.</small>
        <button className="tasky-settings-save" disabled={saving}>Save changes</button></form></section>
      <section className="tasky-settings-section"><div><h2>Change password</h2><p>Use your current password to verify the change.</p></div>
        <form onSubmit={updatePassword}><label htmlFor="current-pass">Current password</label><input id="current-pass" type="password" autoComplete="current-password" required value={currentPassword} onChange={e=>setCurrentPassword(e.target.value)}/>
        <label htmlFor="new-pass">New password</label><input id="new-pass" type="password" autoComplete="new-password" minLength={8} required value={newPassword} onChange={e=>setNewPassword(e.target.value)}/><small className="tasky-field-help">8+ characters including uppercase, lowercase, and a number.</small>
        <label htmlFor="confirm-new">Confirm new password</label><input id="confirm-new" type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)}/>
        <button className="tasky-settings-save" disabled={saving}>Update password</button></form></section>
    </div>
  </div>;
}
