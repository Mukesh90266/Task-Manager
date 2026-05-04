import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  DndContext, PointerSensor, useSensor, useSensors, DragOverlay, closestCenter,
} from '@dnd-kit/core';
import {
  SortableContext, verticalListSortingStrategy, useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  RiAddLine, RiCloseLine, RiCalendarLine, RiArrowLeftLine, RiUserLine, RiDeleteBinLine,
} from 'react-icons/ri';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';
import StatusBadge, { PriorityBadge } from '../components/Badge';

const COLUMNS = [
  { id: 'todo', label: 'Todo', color: 'var(--text-dim)' },
  { id: 'in-progress', label: 'In Progress', color: 'var(--secondary)' },
  { id: 'done', label: 'Done', color: 'var(--primary)' },
];

const Avatar = ({ user, size = 32 }) => {
  const initials = user?.name ? user.name[0].toUpperCase() : '?';
  return (
    <div className="sidebar-avatar" style={{ 
      width: size, height: size, fontSize: size * 0.4, 
      border: '2px solid var(--border)'
    }} title={user?.name}>
      {user?.avatar ? <img src={user.avatar} alt={user.name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} /> : initials}
    </div>
  );
};

const TaskCard = ({ task, isDragging }) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: task._id });
  const style = { 
    transform: CSS.Transform.toString(transform), 
    transition, 
    opacity: isDragging ? 0.4 : 1,
    cursor: 'grab'
  };
  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'done';
  const fmt = (d) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : null;
  
  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners} className="task-card card" 
         onMouseDown={(e) => e.currentTarget.style.cursor = 'grabbing'}
         onMouseUp={(e) => e.currentTarget.style.cursor = 'grab'}>
      <p className="task-card-title" style={{ fontSize: '1rem', fontWeight: 600, color: '#fff', marginBottom: 16 }}>{task.title}</p>
      <div className="task-card-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div className="task-card-footer-left">
          <PriorityBadge priority={task.priority} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {task.dueDate && (
            <span className={`task-due ${isOverdue ? 'overdue' : ''}`} style={{ fontSize: '0.8rem', color: isOverdue ? 'var(--accent)' : 'var(--text-dim)', display: 'flex', alignItems: 'center', gap: 4 }}>
              <RiCalendarLine /> {fmt(task.dueDate)}
            </span>
          )}
          {task.assignedTo && <Avatar user={task.assignedTo} size={28} />}
        </div>
      </div>
    </div>
  );
};

const KanbanColumn = ({ column, tasks, onAddTask }) => {
  const { setNodeRef } = useSortable({ id: column.id });
  return (
    <div ref={setNodeRef} className="kanban-column" style={{ background: 'rgba(255,255,255,0.02)', borderRadius: '20px', padding: '24px', border: '1px solid var(--border)' }}>
      <div className="kanban-column-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <span className="kanban-column-title" style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '1rem', fontWeight: 700, color: '#fff' }}>
          <span style={{ width: 10, height: 10, borderRadius: '50%', background: column.color, display: 'inline-block', boxShadow: `0 0 10px ${column.color}` }} />
          {column.label}
          <span className="kanban-count" style={{ background: 'rgba(255,255,255,0.05)', padding: '2px 10px', borderRadius: '12px', fontSize: '0.8rem', color: 'var(--text-dim)' }}>{tasks.length}</span>
        </span>
        {onAddTask && (
          <button className="btn-secondary" onClick={onAddTask} title="Add task" style={{ padding: '6px', borderRadius: '8px' }}>
            <RiAddLine size={18} />
          </button>
        )}
      </div>
      <SortableContext items={tasks.map((t) => t._id)} strategy={verticalListSortingStrategy}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {tasks.map((task) => <TaskCard key={task._id} task={task} />)}
        </div>
      </SortableContext>
      {tasks.length === 0 && (
        <div style={{ textAlign: 'center', color: 'var(--text-dim)', fontSize: '0.9rem', padding: '40px 0', border: '2px dashed var(--border)', borderRadius: '16px', marginTop: 16 }}>
          No tasks yet
        </div>
      )}
    </div>
  );
};

const ProjectDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin, user } = useAuth();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTask, setActiveTask] = useState(null);

  const [showTaskModal, setShowTaskModal] = useState(false);
  const [defaultStatus, setDefaultStatus] = useState('todo');
  const [taskForm, setTaskForm] = useState({ title: '', description: '', priority: 'medium', dueDate: '', assignedTo: '' });
  const [taskErrors, setTaskErrors] = useState({});
  const [savingTask, setSavingTask] = useState(false);

  const [showAddMember, setShowAddMember] = useState(false);
  const [allUsers, setAllUsers] = useState([]);
  const [addingMember, setAddingMember] = useState(false);

  const fetchProject = async () => {
    try {
      const { data } = await api.get(`/projects/${id}`);
      setProject(data);
      setTasks(data.tasks || []);
    } catch {
      toast.error('Failed to load project');
      navigate('/projects');
    } finally { setLoading(false); }
  };

  useEffect(() => {
    fetchProject();
    if (isAdmin) api.get('/users').then(({ data }) => setAllUsers(data)).catch(() => {});
  }, [id]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const getColumn = (taskId) => tasks.find((t) => t._id === taskId)?.status;

  const handleDragStart = ({ active }) => {
    setActiveTask(tasks.find((t) => t._id === active.id) || null);
  };

  const handleDragEnd = async ({ active, over }) => {
    setActiveTask(null);
    if (!over || active.id === over.id) return;

    const sourceStatus = getColumn(active.id);
    const targetStatus = COLUMNS.find((c) => c.id === over.id)?.id || getColumn(over.id);

    if (!targetStatus || sourceStatus === targetStatus) return;

    setTasks((prev) => prev.map((t) => t._id === active.id ? { ...t, status: targetStatus } : t));

    try {
      await api.put(`/tasks/${active.id}`, { status: targetStatus });
      toast.success('Task status updated');
    } catch {
      toast.error('Failed to update task');
      setTasks((prev) => prev.map((t) => t._id === active.id ? { ...t, status: sourceStatus } : t));
    }
  };

  const openAddTask = (status = 'todo') => {
    setDefaultStatus(status);
    setTaskForm({ title: '', description: '', priority: 'medium', dueDate: '', assignedTo: '' });
    setTaskErrors({});
    setShowTaskModal(true);
  };

  const handleCreateTask = async (ev) => {
    ev.preventDefault();
    const e = {};
    if (!taskForm.title.trim()) e.title = 'Title is required';
    if (Object.keys(e).length) { setTaskErrors(e); return; }
    setSavingTask(true);
    try {
      const payload = {
        title: taskForm.title,
        description: taskForm.description,
        project: id,
        priority: taskForm.priority,
        status: defaultStatus,
        assignedTo: taskForm.assignedTo || undefined,
        dueDate: taskForm.dueDate || undefined,
      };
      const { data } = await api.post('/tasks', payload);
      setTasks((prev) => [...prev, data]);
      setShowTaskModal(false);
      toast.success('Task created!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create task');
    } finally { setSavingTask(false); }
  };

  const handleDeleteProject = async () => {
    if (!window.confirm(`Are you sure you want to delete "${project.name}"? This will permanently remove all associated tasks.`)) return;
    
    try {
      await api.delete(`/projects/${id}`);
      toast.success('Project deleted successfully');
      navigate('/projects');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete project');
    }
  };

  const handleAddMember = async (userId) => {
    setAddingMember(true);
    try {
      await api.post(`/projects/${id}/members`, { userId });
      toast.success('Member added');
      fetchProject();
      setShowAddMember(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add member');
    } finally { setAddingMember(false); }
  };

  const handleRemoveMember = async (userId) => {
    if (!window.confirm('Remove this member?')) return;
    try {
      await api.delete(`/projects/${id}/members/${userId}`);
      toast.success('Member removed');
      fetchProject();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove member');
    }
  };

  const isMember = project?.members?.some((m) => (m._id || m) === user?._id);
  const canAddTasks = isAdmin || isMember;

  const fmt = (d) => d ? new Date(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : null;

  const nonMembers = allUsers.filter(
    (u) => !project?.members?.some((m) => (m._id || m).toString() === u._id.toString())
  );

  if (loading) return <Spinner fullPage />;
  if (!project) return null;

  return (
    <div className="animate-fade-in">
      <button className="btn btn-secondary btn-sm" onClick={() => navigate('/projects')} style={{ marginBottom: 32 }}>
        <RiArrowLeftLine /> Back to Projects
      </button>

      <div className="card" style={{ marginBottom: 40, padding: '40px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 24, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '300px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
              <h1 style={{ fontSize: '2.5rem', color: '#fff' }}>{project.name}</h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <StatusBadge status={project.status} />
                {isAdmin && (
                  <button 
                    className="btn-logout" 
                    onClick={handleDeleteProject}
                    style={{ 
                      width: 40, height: 40, padding: 0, borderRadius: '10px', 
                      background: 'rgba(244, 63, 94, 0.05)', border: 'none', color: 'var(--accent)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}
                    title="Delete Project"
                  >
                    <RiDeleteBinLine size={18} />
                  </button>
                )}
              </div>
            </div>
            {project.description && <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', marginBottom: 24, maxWidth: '800px' }}>{project.description}</p>}
            <div style={{ display: 'flex', gap: 32, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-dim)', fontWeight: 600, textTransform: 'uppercase' }}>Project Owner</span>
                <span style={{ color: '#fff', fontWeight: 600 }}>{project.owner?.name}</span>
              </div>
              {project.deadline && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-dim)', fontWeight: 600, textTransform: 'uppercase' }}>Deadline</span>
                  <span style={{ color: new Date(project.deadline) < new Date() ? 'var(--accent)' : '#fff', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <RiCalendarLine /> {fmt(project.deadline)}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 20 }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-dim)', fontWeight: 600, textTransform: 'uppercase' }}>Team Members</span>
              <div className="member-avatars" style={{ display: 'flex', marginLeft: 10 }}>
                {project.members?.map((m) => (
                  <div key={m._id} style={{ position: 'relative', marginLeft: -10 }}>
                    <div className="sidebar-avatar" title={m.name} style={{ width: 42, height: 42, border: '3px solid var(--bg-card)' }}>
                      {m.avatar ? <img src={m.avatar} alt={m.name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} /> : m.name[0].toUpperCase()}
                    </div>
                    {isAdmin && m._id !== project.owner?._id && (
                      <button
                        onClick={() => handleRemoveMember(m._id)}
                        style={{
                          position: 'absolute', top: -2, right: -2,
                          width: 18, height: 18, borderRadius: '50%',
                          background: 'var(--accent)', border: '2px solid var(--bg-card)',
                          color: '#fff', fontSize: '0.65rem', cursor: 'pointer',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          zIndex: 2
                        }}
                      >✕</button>
                    )}
                  </div>
                ))}
              </div>
            </div>
            {isAdmin && (
              <button className="btn btn-secondary" onClick={() => setShowAddMember(true)} style={{ padding: '10px 20px', borderRadius: '12px' }}>
                <RiUserLine /> Add Team Member
              </button>
            )}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <h2 style={{ fontSize: '1.5rem', color: '#fff' }}>Kanban Board</h2>
        {canAddTasks && (
          <button className="btn btn-primary" onClick={() => openAddTask('todo')}>
            <RiAddLine size={20} /> Create New Task
          </button>
        )}
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="kanban-board" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: 24, alignItems: 'start' }}>
          {COLUMNS.map((col) => (
            <KanbanColumn
              key={col.id}
              column={col}
              tasks={tasks.filter((t) => t.status === col.id)}
              onAddTask={canAddTasks ? () => openAddTask(col.id) : null}
            />
          ))}
        </div>
        <DragOverlay>
          {activeTask && (
            <div className="task-card card" style={{ opacity: 0.9, transform: 'rotate(3deg)', boxShadow: '0 20px 60px rgba(0,0,0,0.6)', cursor: 'grabbing', border: '1px solid var(--primary)' }}>
              <p className="task-card-title" style={{ fontSize: '1rem', fontWeight: 600, color: '#fff', marginBottom: 16 }}>{activeTask.title}</p>
              <div className="task-card-footer">
                <PriorityBadge priority={activeTask.priority} />
              </div>
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {/* Add Task Modal */}
      {showTaskModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowTaskModal(false)}>
          <div className="modal card" style={{ maxWidth: 550 }}>
            <div className="modal-header" style={{ marginBottom: 32 }}>
              <h3 style={{ fontSize: '1.5rem' }}>Create New Task</h3>
              <button className="modal-close" onClick={() => setShowTaskModal(false)}><RiCloseLine size={24} /></button>
            </div>
            <form onSubmit={handleCreateTask}>
              <div className="form-group" style={{ marginBottom: 20 }}>
                <label style={{ color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>Task Title *</label>
                <input
                  placeholder="What needs to be done?"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                />
                {taskErrors.title && <p className="form-error" style={{ color: 'var(--accent)', fontSize: '0.85rem', marginTop: 8 }}>{taskErrors.title}</p>}
              </div>
              <div className="form-group" style={{ marginBottom: 20 }}>
                <label style={{ color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>Description</label>
                <textarea
                  rows={3}
                  placeholder="Provide more details about this task…"
                  value={taskForm.description}
                  onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                  style={{ resize: 'vertical' }}
                />
              </div>
              <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
                <div className="form-group">
                  <label style={{ color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>Priority</label>
                  <select value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}>
                    <option value="low">Low Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="high">High Priority</option>
                  </select>
                </div>
                <div className="form-group">
                  <label style={{ color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>Due Date</label>
                  <input
                    type="date"
                    value={taskForm.dueDate}
                    onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-group" style={{ marginBottom: 32 }}>
                <label style={{ color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>Assign Member</label>
                <select value={taskForm.assignedTo} onChange={(e) => setTaskForm({ ...taskForm, assignedTo: e.target.value })}>
                  <option value="">Unassigned</option>
                  {project.members?.map((m) => (
                    <option key={m._id} value={m._id}>{m.name}</option>
                  ))}
                </select>
              </div>
              <div className="modal-footer" style={{ borderTop: '1px solid var(--border)', paddingTop: 24, display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowTaskModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={savingTask} style={{ padding: '12px 32px' }}>
                  {savingTask ? <Spinner size="sm" /> : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      {showAddMember && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowAddMember(false)}>
          <div className="modal card" style={{ maxWidth: 500 }}>
            <div className="modal-header" style={{ marginBottom: 32 }}>
              <h3 style={{ fontSize: '1.5rem' }}>Invite Team Member</h3>
              <button className="modal-close" onClick={() => setShowAddMember(false)}><RiCloseLine size={24} /></button>
            </div>
            {nonMembers.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 0' }}>
                <RiUserLine size={48} style={{ color: 'var(--text-dim)', marginBottom: 16 }} />
                <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>All available users are already in this project.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxHeight: '400px', overflowY: 'auto', paddingRight: '8px' }}>
                {nonMembers.map((u) => (
                  <div key={u._id} style={{ 
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between', 
                    padding: '16px', background: 'rgba(255,255,255,0.03)', borderRadius: '16px', 
                    border: '1px solid var(--border)', transition: 'var(--transition-smooth)'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div className="sidebar-avatar" style={{ width: 40, height: 40 }}>{u.name[0].toUpperCase()}</div>
                      <div>
                        <p style={{ fontSize: '1rem', fontWeight: 600, color: '#fff' }}>{u.name}</p>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>{u.email}</p>
                      </div>
                    </div>
                    <button className="btn btn-primary btn-sm" onClick={() => handleAddMember(u._id)} disabled={addingMember}>
                      Invite
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectDetail;


