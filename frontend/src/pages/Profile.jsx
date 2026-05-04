import { useState } from 'react';
import toast from 'react-hot-toast';
import { RiUserLine, RiLockLine, RiSaveLine } from 'react-icons/ri';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';

const Profile = () => {
  const { user, updateUser } = useAuth();

  const [profileForm, setProfileForm] = useState({ name: user?.name || '', avatar: user?.avatar || '' });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileErrors, setProfileErrors] = useState({});

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwErrors, setPwErrors] = useState({});

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : '?';

  const handleProfileSave = async (ev) => {
    ev.preventDefault();
    const e = {};
    if (!profileForm.name.trim()) e.name = 'Name is required';
    if (Object.keys(e).length) { setProfileErrors(e); return; }
    setProfileErrors({});
    setProfileSaving(true);
    try {
      const { data } = await api.put('/auth/me', { name: profileForm.name.trim(), avatar: profileForm.avatar });
      updateUser(data);
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally { setProfileSaving(false); }
  };

  const handlePasswordSave = async (ev) => {
    ev.preventDefault();
    const e = {};
    if (!pwForm.currentPassword) e.currentPassword = 'Current password is required';
    if (!pwForm.newPassword) e.newPassword = 'New password is required';
    else if (pwForm.newPassword.length < 6) e.newPassword = 'Minimum 6 characters';
    if (pwForm.newPassword !== pwForm.confirmPassword) e.confirmPassword = 'Passwords do not match';
    if (Object.keys(e).length) { setPwErrors(e); return; }
    setPwErrors({});
    setPwSaving(true);
    try {
      await api.put('/auth/me/password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      toast.success('Password changed!');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally { setPwSaving(false); }
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header" style={{ marginBottom: 40 }}>
        <div>
          <h1 style={{ fontSize: '2.5rem' }}>Your Profile</h1>
          <p className="page-subtitle" style={{ fontSize: '1.1rem', marginTop: 8 }}>Manage your account settings and preferences</p>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 48 }}>
        <div style={{ textAlign: 'center' }}>
          <div className="sidebar-avatar" style={{ width: 120, height: 120, margin: '0 auto 24px', fontSize: '3rem', border: '4px solid var(--border)', boxShadow: '0 0 30px var(--primary-glow)' }}>
            {profileForm.avatar ? (
              <img src={profileForm.avatar} alt={user?.name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
            ) : initials}
          </div>
          <h2 style={{ fontSize: '1.75rem', color: '#fff' }}>{user?.name}</h2>
          <div style={{ marginTop: 12 }}>
            <span className={`badge badge-${user?.role}`} style={{ padding: '6px 16px', fontSize: '0.8rem' }}>{user?.role}</span>
          </div>
        </div>
      </div>

      <div className="profile-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: 32 }}>
        {/* Profile Info */}
        <div className="card" style={{ padding: '32px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 32, paddingBottom: 16, borderBottom: '1px solid var(--border)' }}>
            <RiUserLine size={24} style={{ color: 'var(--primary)' }} />
            <h3 style={{ fontSize: '1.25rem' }}>Personal Information</h3>
          </div>
          <form onSubmit={handleProfileSave}>
            <div className="form-group" style={{ marginBottom: 20 }}>
              <label style={{ color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>Display Name</label>
              <input
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                placeholder="Enter your name"
              />
              {profileErrors.name && <p className="form-error" style={{ color: 'var(--accent)', marginTop: 8 }}>{profileErrors.name}</p>}
            </div>
            <div className="form-group" style={{ marginBottom: 20 }}>
              <label style={{ color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>Email Address</label>
              <input
                value={user?.email || ''}
                disabled
                style={{ opacity: 0.5, cursor: 'not-allowed', background: 'rgba(255,255,255,0.02)' }}
              />
              <p style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginTop: 8 }}>The registered email cannot be changed.</p>
            </div>
            <div className="form-group" style={{ marginBottom: 32 }}>
              <label style={{ color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>Avatar URL</label>
              <input
                value={profileForm.avatar}
                onChange={(e) => setProfileForm({ ...profileForm, avatar: e.target.value })}
                placeholder="https://images.unsplash.com/..."
              />
            </div>
            <button type="submit" className="btn btn-primary w-full" disabled={profileSaving} style={{ justifyContent: 'center', height: 48 }}>
              {profileSaving ? <Spinner size="sm" /> : <><RiSaveLine size={18} /> Update Profile</>}
            </button>
          </form>
        </div>

        {/* Change Password */}
        <div className="card" style={{ padding: '32px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 32, paddingBottom: 16, borderBottom: '1px solid var(--border)' }}>
            <RiLockLine size={24} style={{ color: 'var(--secondary)' }} />
            <h3 style={{ fontSize: '1.25rem' }}>Security Settings</h3>
          </div>
          <form onSubmit={handlePasswordSave}>
            <div className="form-group" style={{ marginBottom: 20 }}>
              <label style={{ color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>Current Password</label>
              <input
                type="password"
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                placeholder="••••••••"
              />
              {pwErrors.currentPassword && <p className="form-error" style={{ color: 'var(--accent)', marginTop: 8 }}>{pwErrors.currentPassword}</p>}
            </div>
            <div className="form-group" style={{ marginBottom: 20 }}>
              <label style={{ color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>New Password</label>
              <input
                type="password"
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                placeholder="Min. 6 characters"
              />
              {pwErrors.newPassword && <p className="form-error" style={{ color: 'var(--accent)', marginTop: 8 }}>{pwErrors.newPassword}</p>}
            </div>
            <div className="form-group" style={{ marginBottom: 32 }}>
              <label style={{ color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>Confirm New Password</label>
              <input
                type="password"
                value={pwForm.confirmPassword}
                onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                placeholder="Repeat new password"
              />
              {pwErrors.confirmPassword && <p className="form-error" style={{ color: 'var(--accent)', marginTop: 8 }}>{pwErrors.confirmPassword}</p>}
            </div>
            <button type="submit" className="btn btn-primary w-full" disabled={pwSaving} style={{ justifyContent: 'center', height: 48, background: 'linear-gradient(135deg, var(--secondary), #0891b2)' }}>
              {pwSaving ? <Spinner size="sm" /> : <><RiLockLine size={18} /> Update Password</>}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Profile;

