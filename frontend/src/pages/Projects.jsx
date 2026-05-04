import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { RiAddLine, RiFolderLine, RiTeamLine, RiTaskLine, RiCalendarLine, RiCloseLine, RiDeleteBinLine } from 'react-icons/ri';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';
import StatusBadge from '../components/Badge';

const Projects = () => {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', deadline: '', members: [] });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const fetchProjects = async () => {
    try {
      const { data } = await api.get('/projects');
      setProjects(data);
    } catch { toast.error('Failed to load projects'); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    fetchProjects();
    if (isAdmin) {
      api.get('/users').then(({ data }) => setUsers(data)).catch(() => {});
    }
  }, [isAdmin]);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Project name is required';
    if (form.deadline && new Date(form.deadline) <= new Date()) e.deadline = 'Deadline must be a future date';
    return e;
  };

  const handleCreate = async (ev) => {
    ev.preventDefault();
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setSaving(true);
    try {
      await api.post('/projects', {
        name: form.name,
        description: form.description,
        deadline: form.deadline || undefined,
        members: form.members,
      });
      toast.success('Project created!');
      setShowModal(false);
      setForm({ name: '', description: '', deadline: '', members: [] });
      fetchProjects();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create project');
    } finally { setSaving(false); }
  };

  const handleDelete = async (ev, id, name) => {
    ev.stopPropagation(); // Prevent card click navigation
    if (!window.confirm(`Are you sure you want to delete "${name}"? This will permanently remove all associated tasks.`)) return;
    
    try {
      await api.delete(`/projects/${id}`);
      toast.success('Project deleted successfully');
      setProjects(prev => prev.filter(p => p._id !== id));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete project');
    }
  };

  const toggleMember = (id) => {
    setForm((f) => ({
      ...f,
      members: f.members.includes(id) ? f.members.filter((m) => m !== id) : [...f.members, id],
    }));
  };

  const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : null;

  if (loading) return <Spinner fullPage />;

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 style={{ fontSize: '2.5rem' }}>Projects</h1>
          <p className="page-subtitle" style={{ fontSize: '1.1rem', marginTop: 8 }}>{projects.length} active project{projects.length !== 1 ? 's' : ''}</p>
        </div>
        {isAdmin && (
          <button id="new-project-btn" className="btn btn-primary" onClick={() => setShowModal(true)} style={{ height: 'fit-content' }}>
            <RiAddLine size={20} /> New Project
          </button>
        )}
      </div>

      {projects.length === 0 ? (
        <div className="empty-state card" style={{ padding: '80px 40px' }}>
          <RiFolderLine size={48} style={{ color: 'var(--text-dim)', marginBottom: 24 }} />
          <h3 style={{ fontSize: '1.5rem', marginBottom: 12 }}>No projects yet</h3>
          <p style={{ fontSize: '1.1rem', color: 'var(--text-muted)' }}>{isAdmin ? 'Create your first project to get started and lead your team to success.' : 'You are not a member of any project yet. Ask an admin to add you.'}</p>
          {isAdmin && (
            <button className="btn btn-primary" onClick={() => setShowModal(true)} style={{ marginTop: 32 }}>
              Get Started
            </button>
          )}
        </div>
      ) : (
        <div className="grid-3" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 24 }}>
          {projects.map((p) => (
            <div key={p._id} className="project-card card" onClick={() => navigate(`/projects/${p._id}`)} style={{ cursor: 'pointer', position: 'relative' }}>
              <div className="project-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                <h3 className="project-card-title" style={{ fontSize: '1.25rem', color: '#fff', paddingRight: isAdmin ? '32px' : '0' }}>{p.name}</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <StatusBadge status={p.status} />
                  {isAdmin && (
                    <button 
                      className="btn-logout" 
                      onClick={(e) => handleDelete(e, p._id, p.name)}
                      style={{ 
                        width: 32, height: 32, padding: 0, borderRadius: '8px', 
                        background: 'rgba(244, 63, 94, 0.05)', border: 'none', color: 'var(--accent)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                      }}
                      title="Delete Project"
                    >
                      <RiDeleteBinLine size={16} />
                    </button>
                  )}
                </div>
              </div>
              {p.description && <p className="project-card-desc" style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: 24, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{p.description}</p>}
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: '0.85rem', color: 'var(--text-dim)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><RiTeamLine /> {p.members?.length || 0} members</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><RiTaskLine /> {p.taskCount || 0} tasks</span>
                </div>
                {p.deadline && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', color: new Date(p.deadline) < new Date() ? 'var(--accent)' : 'var(--text-dim)' }}>
                    <RiCalendarLine /> Deadline: {formatDate(p.deadline)}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: 16, borderTop: '1px solid var(--border)' }}>
                <div className="member-avatars" style={{ display: 'flex', marginLeft: 6 }}>
                  {p.members?.slice(0, 4).map((m) => (
                    <div key={m._id} className="sidebar-avatar" style={{ width: 30, height: 30, fontSize: '0.75rem', marginLeft: -6, border: '2px solid var(--bg-card)' }} title={m.name}>
                      {m.avatar ? <img src={m.avatar} alt={m.name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} /> : m.name[0].toUpperCase()}
                    </div>
                  ))}
                  {p.members?.length > 4 && (
                    <div className="sidebar-avatar" style={{ width: 30, height: 30, fontSize: '0.7rem', marginLeft: -6, border: '2px solid var(--bg-card)', background: 'var(--bg-surface)' }}>
                      +{p.members.length - 4}
                    </div>
                  )}
                </div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>
                  by <span style={{ color: 'var(--text-muted)' }}>{p.owner?.name}</span>
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal card" style={{ maxWidth: 500 }}>
            <div className="modal-header" style={{ marginBottom: 32 }}>
              <h3 style={{ fontSize: '1.5rem' }}>Create New Project</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}><RiCloseLine size={24} /></button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-group" style={{ marginBottom: 24 }}>
                <label style={{ color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>Project Name *</label>
                <input
                  id="project-name-input"
                  placeholder="e.g. Website Redesign"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
                {errors.name && <p className="form-error" style={{ color: 'var(--accent)', fontSize: '0.85rem', marginTop: 8 }}>{errors.name}</p>}
              </div>
              <div className="form-group" style={{ marginBottom: 24 }}>
                <label style={{ color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>Description</label>
                <textarea
                  rows={3}
                  placeholder="What is this project about?"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  style={{ resize: 'vertical' }}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 24 }}>
                <label style={{ color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>Deadline</label>
                <input
                  type="date"
                  value={form.deadline}
                  onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                />
                {errors.deadline && <p className="form-error" style={{ color: 'var(--accent)', fontSize: '0.85rem', marginTop: 8 }}>{errors.deadline}</p>}
              </div>
              {users.length > 0 && (
                <div className="form-group" style={{ marginBottom: 32 }}>
                  <label style={{ color: 'var(--text-muted)', marginBottom: 12, display: 'block' }}>Invite Team Members</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                    {users.map((u) => (
                      <button
                        type="button"
                        key={u._id}
                        onClick={() => toggleMember(u._id)}
                        style={{
                          padding: '8px 16px',
                          borderRadius: '12px',
                          border: '1px solid',
                          borderColor: form.members.includes(u._id) ? 'var(--primary)' : 'var(--border)',
                          background: form.members.includes(u._id) ? 'rgba(139, 92, 246, 0.1)' : 'transparent',
                          color: form.members.includes(u._id) ? 'var(--primary)' : 'var(--text-dim)',
                          fontSize: '0.9rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          transition: 'var(--transition-smooth)',
                        }}
                      >
                        {u.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="modal-footer" style={{ borderTop: '1px solid var(--border)', paddingTop: 24, display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving} style={{ padding: '12px 32px' }}>
                  {saving ? <Spinner size="sm" /> : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Projects;


