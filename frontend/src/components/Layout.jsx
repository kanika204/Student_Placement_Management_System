import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

const NAV_ITEMS_BY_ROLE = {
  student: [
    { to: '/student/dashboard', label: 'Dashboard' },
    { to: '/student/profile', label: 'My Profile' },
    { to: '/student/drives', label: 'Placement Drives' },
    { to: '/student/applications', label: 'My Applications' },
    { to: '/student/interviews', label: 'Interview Schedule' },
    { to: '/notifications', label: 'Notifications' },
  ],
  company: [
    { to: '/company/dashboard', label: 'Dashboard' },
    { to: '/company/profile', label: 'Company Profile' },
    { to: '/company/drives', label: 'My Placement Drives' },
    { to: '/company/drives/new', label: 'Create Drive' },
    { to: '/company/applicants', label: 'Applicants' },
    { to: '/company/interviews', label: 'Interview Management' },
    { to: '/notifications', label: 'Notifications' },
  ],
  admin: [
    { to: '/admin/dashboard', label: 'Dashboard' },
    { to: '/admin/students', label: 'Students' },
    { to: '/admin/companies', label: 'Companies' },
    { to: '/admin/drives', label: 'Placement Drives' },
    { to: '/admin/applications', label: 'Applications' },
    { to: '/admin/interviews', label: 'Interviews' },
    { to: '/admin/reports', label: 'Reports' },
    { to: '/notifications', label: 'Notifications' },
  ],
};

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    async function loadUnread() {
      try {
        const data = await apiRequest('/api/notifications');
        if (active) setUnreadCount(data.unreadCount || 0);
      } catch {
        // Ignore transient badge error
      }
    }
    if (user) loadUnread();
    return () => {
      active = false;
    };
  }, [user]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = NAV_ITEMS_BY_ROLE[user?.role] || [];

  return (
    <div className="portal-shell">
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="menu-toggle"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
          >
            Menu
          </button>
          <span className="brand-title">Student Placement Management System</span>
          <span className="brand-subtitle">Training &amp; Placement Cell</span>
        </div>
        <div className="topbar-right">
          <NavLink to="/notifications" className="notif-link">
            Notifications
            {unreadCount > 0 && <span className="notif-count">{unreadCount}</span>}
          </NavLink>
          <div className="user-pill">
            <span>{user?.name}</span>
            <span className="role-tag">{user?.role}</span>
          </div>
          <button type="button" className="btn btn-outline-light btn-sm" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      <div className="portal-body">
        <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
          <div className="sidebar-section-label">{user?.role} Portal</div>
          <ul className="nav-list">
            {navItems.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  onClick={() => setMenuOpen(false)}
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </aside>

        <main className="main-content">{children}</main>
      </div>
    </div>
  );
}
