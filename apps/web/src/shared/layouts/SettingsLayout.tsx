import { Outlet, NavLink } from 'react-router-dom';
import { PermissionGate } from '@/shared/components/PermissionGate';

const settingsNav = [
  { to: '/settings/org', label: 'Organization', permission: 'org.manage' as const },
  { to: '/settings/members', label: 'Members', permission: 'org.invite' as const },
  { to: '/settings/integrations', label: 'Integrations', permission: 'org.manage' as const },
  { to: '/settings/data-export', label: 'Data export', permission: 'billing.manage' as const },
  { to: '/settings/billing', label: 'Billing', permission: 'billing.manage' as const },
];

export function SettingsLayout() {
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="mb-6 text-2xl font-bold text-slate-900">Settings</h1>
      <div className="flex flex-col gap-6 lg:flex-row">
        <nav className="flex gap-2 lg:w-48 lg:flex-col lg:gap-1">
          {settingsNav.map((item) => {
            const link = (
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
            );
            if ('permission' in item && item.permission) {
              return (
                <PermissionGate key={item.to} permission={item.permission}>
                  {link}
                </PermissionGate>
              );
            }
            return link;
          })}
        </nav>
        <div className="flex-1 rounded-xl border border-slate-200 bg-white p-6">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
