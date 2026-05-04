import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { RiDeleteBinLine } from 'react-icons/ri';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';

const Team = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingRole, setUpdatingRole] = useState(null);

  useEffect(() => {
    api.get('/users')
      .then(({ data }) => setUsers(data))
      .catch(() => toast.error('Failed to load team'))
      .finally(() => setLoading(false));
  }, []);

  const handleRoleChange = async (userId, newRole) => {
    setUpdatingRole(userId);
    try {
      const { data } = await api.put(`/users/${userId}/role`, { role: newRole });
      setUsers((prev) => prev.map((u) => u._id === data._id ? { ...u, role: data.role } : u));
      toast.success(`Role updated to ${newRole}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update role');
    } finally { setUpdatingRole(null); }
  };

  const handleDelete = async (userId, name) => {
    if (!window.confirm(`Delete user "${name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/users/${userId}`);
      setUsers((prev) => prev.filter((u) => u._id !== userId));
      toast.success('User deleted');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete user');
    }
  };

  const initials = (name) => name ? name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) : '?';
  const fmt = (d) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';

  if (loading) return <Spinner fullPage />;

  return (
    <div className="animate-fade-in">
      <div className="page-header" style={{ marginBottom: 40 }}>
        <div>
          <h1 style={{ fontSize: '2.5rem' }}>Team Management</h1>
          <p className="page-subtitle" style={{ fontSize: '1.1rem', marginTop: 8 }}>{users.length} registered team member{users.length !== 1 ? 's' : ''}</p>
        </div>
      </div>

      <div className="table-wrapper card" style={{ padding: 0, overflow: 'hidden' }}>
        <table>
          <thead>
            <tr>
              <th style={{ padding: '24px' }}>User</th>
              <th>Email</th>
              <th>Role</th>
              <th>Joined</th>
              <th style={{ textAlign: 'right', paddingRight: '24px' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const isSelf = u._id === currentUser?._id;
              return (
                <tr key={u._id} style={{ transition: 'var(--transition-smooth)' }}>
                  <td style={{ padding: '16px 24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                      <div className="sidebar-avatar" style={{ width: 40, height: 40, border: '2px solid var(--border)' }}>
                        {u.avatar ? <img src={u.avatar} alt={u.name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} /> : initials(u.name)}
                      </div>
                      <div>
                        <p style={{ fontWeight: 600, fontSize: '1rem', color: '#fff' }}>
                          {u.name} {isSelf && <span style={{ fontSize: '0.75rem', color: 'var(--primary)', background: 'rgba(139, 92, 246, 0.1)', padding: '2px 8px', borderRadius: '4px', marginLeft: 8 }}>YOU</span>}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td style={{ color: 'var(--text-muted)' }}>{u.email}</td>
                  <td>
                    <select
                      value={u.role}
                      disabled={isSelf || updatingRole === u._id}
                      onChange={(e) => handleRoleChange(u._id, e.target.value)}
                      style={{
                        width: 'auto',
                        padding: '8px 12px',
                        fontSize: '0.85rem',
                        fontWeight: 600,
                        borderRadius: '8px',
                        background: 'rgba(255,255,255,0.03)',
                        border: '1px solid var(--border)',
                        color: u.role === 'admin' ? 'var(--secondary)' : 'var(--text-muted)',
                        cursor: isSelf ? 'not-allowed' : 'pointer',
                        opacity: updatingRole === u._id ? 0.5 : 1,
                      }}
                    >
                      <option value="member">Member</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td style={{ color: 'var(--text-dim)', fontSize: '0.9rem' }}>{fmt(u.createdAt)}</td>
                  <td style={{ textAlign: 'right', paddingRight: '24px' }}>
                    <button
                      className="btn-logout"
                      onClick={() => handleDelete(u._id, u.name)}
                      disabled={isSelf}
                      title={isSelf ? 'Cannot delete yourself' : 'Delete user'}
                      style={{ 
                        width: '40px', height: '40px', padding: 0, borderRadius: '10px',
                        background: isSelf ? 'transparent' : 'rgba(244, 63, 94, 0.05)',
                        color: isSelf ? 'var(--border)' : 'var(--accent)', 
                        borderColor: isSelf ? 'var(--border)' : 'rgba(244, 63, 94, 0.1)',
                        cursor: isSelf ? 'not-allowed' : 'pointer',
                        display: 'inline-flex', alignItems: 'center', justifySelf: 'center'
                      }}
                    >
                      <RiDeleteBinLine size={18} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Team;
