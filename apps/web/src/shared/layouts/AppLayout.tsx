import { Outlet, Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/stores/auth-store';
import { PermissionGate } from '@/shared/components/PermissionGate';

const navItems = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/projects', label: 'Projects' },
];

export function AppLayout() {
  const navigate = useNavigate();
  const { user, currentOrg, logout } = useAuthStore();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-brand-600 focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to main content
      </a>
      <aside className="hidden w-64 flex-shrink-0 border-r border-slate-200 bg-white lg:block" aria-label="Primary">
        <div className="border-b border-slate-200 px-6 py-5">
          <Link to="/dashboard" className="text-lg font-bold text-brand-700">
            FMOS
          </Link>
          {currentOrg && (
            <p className="mt-1 truncate text-sm text-slate-500">{currentOrg.name}</p>
          )}
        </div>
        <nav className="space-y-1 p-4">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2 text-sm font-medium ${
                  isActive
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-700 hover:bg-slate-100'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <PermissionGate permission="rules.manage">
            <NavLink
              to="/admin/rules"
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2 text-sm font-medium ${
                  isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-700 hover:bg-slate-100'
                }`
              }
            >
              Rules
            </NavLink>
          </PermissionGate>
          <PermissionGate permission="materials.manage">
            <NavLink
              to="/admin/inventory"
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2 text-sm font-medium ${
                  isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-700 hover:bg-slate-100'
                }`
              }
            >
              Inventory
            </NavLink>
          </PermissionGate>
          <PermissionGate permission="templates.read">
            <NavLink
              to="/templates"
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2 text-sm font-medium ${
                  isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-700 hover:bg-slate-100'
                }`
              }
            >
              Templates
            </NavLink>
          </PermissionGate>
          {user?.isSuperUser && (
            <NavLink
              to="/platform/admin"
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2 text-sm font-medium ${
                  isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-700 hover:bg-slate-100'
                }`
              }
            >
              Platform Admin
            </NavLink>
          )}
          <NavLink
            to="/settings/members"
            className={({ isActive }) =>
              `block rounded-lg px-3 py-2 text-sm font-medium ${
                isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-700 hover:bg-slate-100'
              }`
            }
          >
            Settings
          </NavLink>
        </nav>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div className="lg:hidden">
            <Link to="/dashboard" className="text-lg font-bold text-brand-700">
              FMOS
            </Link>
          </div>
          <div className="ml-auto flex items-center gap-4">
            <span className="hidden text-sm text-slate-600 sm:inline">{user?.email}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Sign out
            </button>
          </div>
        </header>
        <main id="main-content" className="flex-1 p-6" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
