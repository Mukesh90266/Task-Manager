import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  RiDashboardLine, RiFolderLine, RiTaskLine,
  RiTeamLine, RiUserLine, RiLogoutBoxLine, RiMenuLine, RiCloseLine,
} from 'react-icons/ri';
import { useAuth } from '../context/AuthContext';

const Sidebar = () => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : '?';

  const links = [
    { to: '/dashboard', label: 'Dashboard', icon: <RiDashboardLine /> },
    { to: '/projects', label: 'Projects', icon: <RiFolderLine /> },
    { to: '/tasks', label: 'Tasks', icon: <RiTaskLine /> },
    ...(isAdmin ? [{ to: '/team', label: 'Team', icon: <RiTeamLine /> }] : []),
    { to: '/profile', label: 'Profile', icon: <RiUserLine /> },
  ];

  return (
    <>
      {/* Mobile Toggle */}
      <button 
        className="menu-toggle" 
        onClick={() => setOpen(!open)} 
        style={{ 
          position: 'fixed', top: '20px', left: '20px', zIndex: 200,
          background: 'var(--bg-surface)', border: '1px solid var(--border)',
          color: '#fff', padding: '10px', borderRadius: '12px', backdropFilter: 'var(--glass)'
        }}
      >
        {open ? <RiCloseLine size={24} /> : <RiMenuLine size={24} />}
      </button>

      {/* Overlay */}
      {open && (
        <div 
          className="sidebar-overlay visible" 
          onClick={() => setOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)', zIndex: 99 }}
        />
      )}

      {/* Sidebar Content */}
      <aside className={`sidebar ${open ? 'mobile-open' : ''}`} style={{ transform: (open || window.innerWidth > 1024) ? 'translateX(0)' : 'translateX(-100%)' }}>
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">⚡</div>
          <h2>Team<span>Flow</span></h2>
        </div>

        <nav className="sidebar-nav">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
              onClick={() => setOpen(false)}
            >
              <span style={{ fontSize: '1.2rem' }}>{link.icon}</span>
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-avatar">
              {user?.avatar ? <img src={user.avatar} alt={user.name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} /> : initials}
            </div>
            <div className="sidebar-user-info">
              <p>{user?.name}</p>
              <span className={`badge badge-${user?.role}`}>{user?.role}</span>
            </div>
          </div>
          <button className="btn-logout" onClick={handleLogout}>
            <RiLogoutBoxLine /> Sign out
          </button>
        </div>
      </aside>

      <style dangerouslySetInnerHTML={{ __html: `
        @media (max-width: 1024px) {
          .sidebar { transform: translateX(-100%); }
          .sidebar.mobile-open { transform: translateX(0) !important; }
        }
        @media (min-width: 1025px) {
          .menu-toggle { display: none !important; }
          .sidebar { transform: translateX(0) !important; }
        }
      `}} />
    </>
  );
};

export default Sidebar;

