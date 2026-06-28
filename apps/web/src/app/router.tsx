import { lazy, Suspense, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthLayout } from '@/shared/layouts/AuthLayout';
import { AppLayout } from '@/shared/layouts/AppLayout';
import { SettingsLayout } from '@/shared/layouts/SettingsLayout';
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute';

const LoginPage = lazy(() =>
  import('@/features/auth/pages/LoginPage').then((m) => ({ default: m.LoginPage })),
);
const RegisterPage = lazy(() =>
  import('@/features/auth/pages/RegisterPage').then((m) => ({ default: m.RegisterPage })),
);
const ForgotPasswordPage = lazy(() =>
  import('@/features/auth/pages/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })),
);
const DashboardPage = lazy(() =>
  import('@/features/dashboard/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const ProjectListPage = lazy(() =>
  import('@/features/projects/pages/ProjectListPage').then((m) => ({ default: m.ProjectListPage })),
);
const ProjectCreatePage = lazy(() =>
  import('@/features/projects/pages/ProjectCreatePage').then((m) => ({ default: m.ProjectCreatePage })),
);
const ProjectSettingsPage = lazy(() =>
  import('@/features/projects/pages/ProjectSettingsPage').then((m) => ({ default: m.ProjectSettingsPage })),
);
const WorkspaceLayout = lazy(() =>
  import('@/features/workspace/layouts/WorkspaceLayout').then((m) => ({ default: m.WorkspaceLayout })),
);
const WorkspacePage = lazy(() =>
  import('@/features/workspace/pages/WorkspacePage').then((m) => ({ default: m.WorkspacePage })),
);
const RuleManagerPage = lazy(() =>
  import('@/features/admin/rules/pages/RuleManagerPage').then((m) => ({ default: m.RuleManagerPage })),
);
const MaterialsAdminPage = lazy(() =>
  import('@/features/admin/materials/pages/MaterialsAdminPage').then((m) => ({ default: m.MaterialsAdminPage })),
);
const PortalRoute = lazy(() =>
  import('@/features/portal/pages/PortalRoute').then((m) => ({ default: m.PortalRoute })),
);
const BillingPage = lazy(() =>
  import('@/features/billing/pages/BillingPage').then((m) => ({ default: m.BillingPage })),
);
const MembersPage = lazy(() =>
  import('@/features/settings/pages/MembersPage').then((m) => ({ default: m.MembersPage })),
);
const OrgSettingsPage = lazy(() =>
  import('@/features/settings/pages/OrgSettingsPage').then((m) => ({ default: m.OrgSettingsPage })),
);
const ManufacturingPage = lazy(() =>
  import('@/features/manufacturing/pages/ManufacturingPage').then((m) => ({ default: m.ManufacturingPage })),
);
const IntegrationsPage = lazy(() =>
  import('@/features/integrations/pages/IntegrationsPage').then((m) => ({ default: m.IntegrationsPage })),
);
const DataExportPage = lazy(() =>
  import('@/features/gdpr/pages/DataExportPage').then((m) => ({ default: m.DataExportPage })),
);
const TemplatesPage = lazy(() =>
  import('@/features/templates/pages/TemplatesPage').then((m) => ({ default: m.TemplatesPage })),
);
const PlatformAdminPage = lazy(() =>
  import('@/features/platform/pages/PlatformAdminPage').then((m) => ({ default: m.PlatformAdminPage })),
);
const InventoryPage = lazy(() =>
  import('@/features/admin/inventory/pages/InventoryPage').then((m) => ({ default: m.InventoryPage })),
);

function RouteFallback() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent" />
    </div>
  );
}

function Lazy({ children }: { children: ReactNode }) {
  return <Suspense fallback={<RouteFallback />}>{children}</Suspense>;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AuthLayout />}>
          <Route
            path="/login"
            element={
              <Lazy>
                <LoginPage />
              </Lazy>
            }
          />
          <Route
            path="/register"
            element={
              <Lazy>
                <RegisterPage />
              </Lazy>
            }
          />
          <Route
            path="/forgot-password"
            element={
              <Lazy>
                <ForgotPasswordPage />
              </Lazy>
            }
          />
        </Route>

        <Route
          path="/portal/:token"
          element={
            <Lazy>
              <PortalRoute />
            </Lazy>
          }
        />

        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route
            path="/dashboard"
            element={
              <Lazy>
                <DashboardPage />
              </Lazy>
            }
          />
          <Route
            path="/projects"
            element={
              <Lazy>
                <ProjectListPage />
              </Lazy>
            }
          />
          <Route
            path="/projects/new"
            element={
              <ProtectedRoute permission="projects.create">
                <Lazy>
                  <ProjectCreatePage />
                </Lazy>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/rules"
            element={
              <ProtectedRoute permission="rules.manage">
                <Lazy>
                  <RuleManagerPage />
                </Lazy>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/materials"
            element={
              <ProtectedRoute permission="materials.manage">
                <Lazy>
                  <MaterialsAdminPage />
                </Lazy>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/inventory"
            element={
              <ProtectedRoute permission="materials.manage">
                <Lazy>
                  <InventoryPage />
                </Lazy>
              </ProtectedRoute>
            }
          />
          <Route
            path="/templates"
            element={
              <ProtectedRoute permission="templates.read">
                <Lazy>
                  <TemplatesPage />
                </Lazy>
              </ProtectedRoute>
            }
          />
          <Route
            path="/platform/admin"
            element={
              <ProtectedRoute superUserOnly>
                <Lazy>
                  <PlatformAdminPage />
                </Lazy>
              </ProtectedRoute>
            }
          />

          <Route path="/settings" element={<SettingsLayout />}>
            <Route index element={<Navigate to="/settings/org" replace />} />
            <Route
              path="org"
              element={
                <ProtectedRoute permission="org.manage">
                  <Lazy>
                    <OrgSettingsPage />
                  </Lazy>
                </ProtectedRoute>
              }
            />
            <Route
              path="members"
              element={
                <ProtectedRoute permission="org.invite">
                  <Lazy>
                    <MembersPage />
                  </Lazy>
                </ProtectedRoute>
              }
            />
            <Route
              path="billing"
              element={
                <ProtectedRoute permission="billing.manage">
                  <Lazy>
                    <BillingPage />
                  </Lazy>
                </ProtectedRoute>
              }
            />
            <Route
              path="integrations"
              element={
                <ProtectedRoute permission="org.manage">
                  <Lazy>
                    <IntegrationsPage />
                  </Lazy>
                </ProtectedRoute>
              }
            />
            <Route
              path="data-export"
              element={
                <ProtectedRoute permission="billing.manage">
                  <Lazy>
                    <DataExportPage />
                  </Lazy>
                </ProtectedRoute>
              }
            />
          </Route>
        </Route>

        <Route
          path="/workspace/:projectId"
          element={
            <ProtectedRoute permission="projects.read">
              <Lazy>
                <WorkspaceLayout />
              </Lazy>
            </ProtectedRoute>
          }
        >
          <Route
            index
            element={
              <Lazy>
                <WorkspacePage />
              </Lazy>
            }
          />
          <Route
            path="manufacturing"
            element={
              <ProtectedRoute permission="optimization.run">
                <Lazy>
                  <ManufacturingPage />
                </Lazy>
              </ProtectedRoute>
            }
          />
          <Route
            path="settings"
            element={
              <ProtectedRoute permission="projects.update">
                <Lazy>
                  <ProjectSettingsPage />
                </Lazy>
              </ProtectedRoute>
            }
          />
        </Route>

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
