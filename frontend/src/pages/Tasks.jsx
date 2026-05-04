import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import {
  RiEditLine, RiDeleteBinLine, RiCloseLine, RiFilterLine,
} from 'react-icons/ri';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';
import StatusBadge, { PriorityBadge } from '../components/Badge';

const Tasks = () => {
  const { isAdmin, user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ project: '', status: '', priority: '', assignedTo: '' });

  const [editTask, setEditTask] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);

  const buildQuery = (f) => {
    const params = new URLSearchParams();
    if (f.project) params.set('project', f.project);
    if (f.status) params.set('status', f.status);
    if (f.priority) params.set('priority', f.priority);
    if (f.assignedTo) params.set('assignedTo', f.assignedTo);
    return params.toString();
  };

  const fetchTasks = async (f = filters) => {
    try {
      const { data } = await api.get(`/tasks?${buildQuery(f)}`);
      setTasks(data);
    } catch { toast.error('Failed to load tasks'); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    fetchTasks();
    api.get('/projects').then(({ data }) => setProjects(data)).catch(() => {});
    if (isAdmin) api.get('/users').then(({ data }) => setUsers(data)).catch(() => {});
  }, []);

  const handleFilterChange = (key, val) => {
    const next = { ...filters, [key]: val };
    setFilters(next);
    fetchTasks(next);
  };

  const openEdit = (task) => {
    setEditTask(task);
    setEditForm({
      title: task.title,
      description: task.description || '',
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate ? task.dueDate.split('T')[0] : '',
      assignedTo: task.assignedTo?._id || '',
    });
  };

  const handleUpdate = async (ev) => {
    ev.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put(`/tasks/${editTask._id}`, editForm);
      setTasks((prev) => prev.map((t) => t._id === data._id ? data : t));
      toast.success('Task updated!');
      setEditTask(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await api.delete(`/tasks/${id}`);
      setTasks((prev) => prev.filter((t) => t._id !== id));
      toast.success('Task deleted');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete');
    }
  };

  const canEdit = (task) => isAdmin || task.createdBy?._id === user?._id || task.assignedTo?._id === user?._id;
  const canDelete = (task) => isAdmin || task.createdBy?._id === user?._id;

  const fmt = (d) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';
  const isOverdue = (task) => task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'done';

  // project members for the edit modal
  const editProjectMembers = projects.find((p) => p._id === editTask?.project?._id)?.members || [];

  if (loading) return <Spinner fullPage />;

  return (
    <div className="animate-fade-in">
      <div className="page-header" style={{ marginBottom: 32 }}>
        <div>
          <h1 style={{ fontSize: '2.5rem' }}>Global Tasks</h1>
          <p className="page-subtitle" style={{ fontSize: '1.1rem', marginTop: 8 }}>Overview of {tasks.length} task{tasks.length !== 1 ? 's' : ''} across all projects</p>
        </div>
      </div>

      <div className="filters-bar card" style={{ display: 'flex', gap: 16, marginBottom: 32, padding: '20px', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: '200px' }}>
          <select value={filters.project} onChange={(e) => handleFilterChange('project', e.target.value)}>
            <option value="">All Projects</option>
            {projects.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
        </div>
        <div style={{ flex: 1, minWidth: '150px' }}>
          <select value={filters.status} onChange={(e) => handleFilterChange('status', e.target.value)}>
            <option value="">All Statuses</option>
            <option value="todo">Todo</option>
            <option value="in-progress">In Progress</option>
            <option value="done">Done</option>
          </select>
        </div>
        <div style={{ flex: 1, minWidth: '150px' }}>
          <select value={filters.priority} onChange={(e) => handleFilterChange('priority', e.target.value)}>
            <option value="">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
        {isAdmin && (
          <div style={{ flex: 1, minWidth: '150px' }}>
            <select value={filters.assignedTo} onChange={(e) => handleFilterChange('assignedTo', e.target.value)}>
              <option value="">All Assignees</option>
              {users.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
            </select>
          </div>
        )}
        {Object.values(filters).some(Boolean) && (
          <button className="btn btn-secondary" onClick={() => { setFilters({ project: '', status: '', priority: '', assignedTo: '' }); fetchTasks({ project: '', status: '', priority: '', assignedTo: '' }); }}>
            <RiCloseLine size={18} /> Clear
          </button>
        )}
      </div>

      {tasks.length === 0 ? (
        <div className="empty-state card" style={{ padding: '80px 40px' }}>
          <RiFilterLine size={48} style={{ color: 'var(--text-dim)', marginBottom: 24 }} />
          <h3 style={{ fontSize: '1.5rem', marginBottom: 12 }}>No tasks found</h3>
          <p style={{ fontSize: '1.1rem', color: 'var(--text-muted)' }}>Try adjusting your filters or create a new task from a project.</p>
        </div>
      ) : (
        <div className="table-wrapper card" style={{ padding: 0, overflow: 'hidden' }}>
          <table>
            <thead>
              <tr>
                <th style={{ padding: '24px' }}>Title</th>
                <th>Project</th>
                <th>Assignee</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Due Date</th>
                <th style={{ textAlign: 'right', paddingRight: '24px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((task) => (
                <tr key={task._id} style={{ transition: 'var(--transition-smooth)' }}>
                  <td style={{ padding: '16px 24px', maxWidth: 300 }}>
                    <p style={{ fontWeight: 600, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{task.title}</p>
                  </td>
                  <td>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{task.project?.name || '—'}</span>
                  </td>
                  <td>
                    {task.assignedTo ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className="sidebar-avatar" style={{ width: 28, height: 28, fontSize: '0.75rem', border: '2px solid var(--border)' }}>
                          {task.assignedTo.name[0].toUpperCase()}
                        </div>
                        <span style={{ fontSize: '0.9rem', color: 'var(--text-main)' }}>{task.assignedTo.name}</span>
                      </div>
                    ) : <span style={{ color: 'var(--text-dim)', fontSize: '0.85rem' }}>Unassigned</span>}
                  </td>
                  <td><PriorityBadge priority={task.priority} /></td>
                  <td><StatusBadge status={task.status} /></td>
                  <td>
                    <span style={{ fontSize: '0.9rem', color: isOverdue(task) ? 'var(--accent)' : 'var(--text-dim)' }}>
                      {fmt(task.dueDate)}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right', paddingRight: '24px' }}>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      {canEdit(task) && (
                        <button className="btn-secondary" onClick={() => openEdit(task)} title="Edit" style={{ padding: '8px', borderRadius: '8px' }}>
                          <RiEditLine size={16} />
                        </button>
                      )}
                      {canDelete(task) && (
                        <button className="btn-logout" onClick={() => handleDelete(task._id)} title="Delete" style={{ padding: '8px', borderRadius: '8px', width: '34px', height: '34px', border: 'none', background: 'rgba(244, 63, 94, 0.05)', color: 'var(--accent)' }}>
                          <RiDeleteBinLine size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editTask && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setEditTask(null)}>
          <div className="modal card" style={{ maxWidth: 550 }}>
            <div className="modal-header" style={{ marginBottom: 32 }}>
              <h3 style={{ fontSize: '1.5rem' }}>Edit Task</h3>
              <button className="modal-close" onClick={() => setEditTask(null)}><RiCloseLine size={24} /></button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="form-group" style={{ marginBottom: 20 }}>
                <label style={{ color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>Title</label>
                <input value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
              </div>
              {(isAdmin || editTask.createdBy?._id === user?._id) && (
                <>
                  <div className="form-group" style={{ marginBottom: 20 }}>
                    <label style={{ color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>Description</label>
                    <textarea rows={3} value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} style={{ resize: 'vertical' }} />
                  </div>
                  <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
                    <div className="form-group">
                      <label style={{ color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>Priority</label>
                      <select value={editForm.priority} onChange={(e) => setEditForm({ ...editForm, priority: e.target.value })}>
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label style={{ color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>Due Date</label>
                      <input type="date" value={editForm.dueDate} onChange={(e) => setEditForm({ ...editForm, dueDate: e.target.value })} />
                    </div>
                  </div>
                  <div className="form-group" style={{ marginBottom: 20 }}>
                    <label style={{ color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>Assignee</label>
                    <select value={editForm.assignedTo} onChange={(e) => setEditForm({ ...editForm, assignedTo: e.target.value })}>
                      <option value="">Unassigned</option>
                      {(isAdmin ? users : editProjectMembers).map((u) => (
                        <option key={u._id} value={u._id}>{u.name}</option>
                      ))}
                    </select>
                  </div>
                </>
              )}
              <div className="form-group" style={{ marginBottom: 32 }}>
                <label style={{ color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>Status</label>
                <select value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}>
                  <option value="todo">Todo</option>
                  <option value="in-progress">In Progress</option>
                  <option value="done">Done</option>
                </select>
              </div>
              <div className="modal-footer" style={{ borderTop: '1px solid var(--border)', paddingTop: 24, display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setEditTask(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving} style={{ padding: '12px 32px' }}>
                  {saving ? <Spinner size="sm" /> : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Tasks;

